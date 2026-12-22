import { test, expect, type Page } from "@playwright/test";
async function start(
  page: Page,
  response: "failed" | "empty" | "success" | "malformed" | "stale" = "failed",
) {
  // HTTP fixtures also cover requests made through the real service worker.
  await page
    .context()
    .addCookies([
      { name: "fixture_mode", value: response, url: "http://127.0.0.1:4173" },
    ]);
  await page.goto("/");
  await page
    .getByRole("checkbox", {
      name: "I understand StrikeOps is a supplementary personal tool.",
    })
    .check();
  await page
    .getByRole("button", { name: "Open StrikeOps", exact: true })
    .click();
}
const nav = (page: Page, label: string) =>
  page
    .getByRole("navigation")
    .getByRole("button", { name: label, exact: true });
test("failed incident request is unavailable, never an empty list", async ({
  page,
}) => {
  await start(page);
  await nav(page, "Incidents").click();
  await expect(
    page.getByText("Incident information unavailable", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "No incident dataset is available here. This does not indicate an absence of incidents.",
    ),
  ).toBeVisible();
  await expect(page.getByText("No matching published reports")).toHaveCount(0);
});
test("successful empty feed is explicitly distinguished from failure", async ({
  page,
}) => {
  await start(page, "empty");
  await nav(page, "Incidents").click();
  await expect(page.getByText("No matching published reports")).toBeVisible();
  await expect(
    page.getByText(/provider returned an empty dataset successfully/),
  ).toBeVisible();
});
test("watchlist, local deployment, checklist and journal persist across reload", async ({
  page,
}) => {
  await start(page, "success");
  await nav(page, "Incidents").click();
  await page.getByRole("button", { name: /TEST FIXTURE INCIDENT/ }).click();
  await page
    .getByRole("button", { name: "Watch incident", exact: true })
    .click();
  await page.getByRole("button", { name: "Close panel" }).click();
  await nav(page, "Deployment").click();
  await page
    .getByRole("button", { name: "Start a deployment", exact: true })
    .click();
  await page
    .getByLabel("Deployment name", { exact: true })
    .fill("TEST ONLY DEPLOYMENT");
  await page.getByLabel("Strike team identifier").fill("Personal test");
  await page
    .getByRole("button", { name: "Start deployment", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "TEST ONLY DEPLOYMENT" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Packing", exact: true }).click();
  await page.getByRole("checkbox", { name: "Helmet and gloves" }).click();
  await expect(
    page.getByRole("checkbox", { name: "Helmet and gloves" }),
  ).toBeChecked();
  await page.getByRole("button", { name: "Journal", exact: true }).click();
  await page
    .getByLabel("Personal journal entry")
    .fill("TEST ONLY JOURNAL NOTE");
  await page.getByRole("button", { name: "Add entry", exact: true }).click();
  await expect(
    page.getByText("TEST ONLY JOURNAL NOTE", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await nav(page, "Deployment").click();
  await page.getByRole("button", { name: "Journal", exact: true }).click();
  await expect(
    page.getByText("TEST ONLY JOURNAL NOTE", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Packing", exact: true }).click();
  await expect(
    page.getByRole("checkbox", { name: "Helmet and gloves" }),
  ).toBeChecked();
});
test("cached incidents and app shell survive network loss", async ({
  page,
  context,
}) => {
  await start(page, "success");
  await nav(page, "Incidents").click();
  await expect(
    page.getByRole("button", { name: /TEST FIXTURE INCIDENT/ }),
  ).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByText(
      "Offline · showing saved information. Check retrieval times.",
    ),
  ).toBeVisible();
  await nav(page, "Incidents").click();
  await expect(
    page.getByRole("button", { name: /TEST FIXTURE INCIDENT/ }),
  ).toBeVisible();
  await expect(
    page.locator(".source-status .status-badge").first(),
  ).toContainText("offline");
});
test("denied GPS, mobile widths and keyboard-accessible settings", async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_ok, error) => {
      error?.({
        code: 1,
        message: "Denied",
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      });
    };
  });
  await start(page);
  await page
    .getByRole("button", { name: "Get current location", exact: true })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "Location permission denied" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Open settings" }).click();
  await expect(
    page.getByRole("dialog", { name: "Settings", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("combobox", { name: "Appearance", exact: true })
    .selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(
    await page.locator("body").evaluate((el) => getComputedStyle(el).color),
  ).toBe("rgb(230, 238, 230)");
  await page.getByRole("button", { name: "Close panel" }).click();
  await expect(
    page.getByRole("button", { name: "Open settings" }),
  ).toBeFocused();
  for (const label of [
    "Map",
    "Weather",
    "Incidents",
    "Deployment",
    "Resources",
  ]) {
    await nav(page, label).click();
    await page.waitForTimeout(100);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  }
});
test("offline reference import stays local and favoured links reorder", async ({
  page,
}) => {
  await start(page);
  await nav(page, "Resources").click();
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "test-reference.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("TEST ONLY OFFLINE REFERENCE"),
    });
  await expect(
    page.getByRole("link", { name: /test-reference.txt/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Favourites", exact: true }).click();
  await page
    .getByRole("button", { name: "Move Bureau of Meteorology up" })
    .click();
  await expect(page.locator(".resource-title").first()).toContainText(
    "Bureau of Meteorology",
  );
});

test("invalid incident response is unavailable and stale data stays labelled stale", async ({
  page,
}) => {
  await start(page, "malformed");
  await nav(page, "Incidents").click();
  await expect(
    page.getByText("Source returned an invalid response."),
  ).toBeVisible();
  await expect(page.getByText("No matching published reports")).toHaveCount(0);
  await page
    .context()
    .addCookies([
      { name: "fixture_mode", value: "stale", url: "http://127.0.0.1:4173" },
    ]);
  await page
    .getByRole("button", { name: "Refresh incidents", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: /TEST FIXTURE INCIDENT/ }),
  ).toBeVisible();
  await expect(
    page.locator(".source-status .status-badge").first(),
  ).toContainText("stale");
});
test("weather chart, wind convention and cached forecast remain functional offline", async ({
  page,
  context,
}) => {
  await start(page, "success");
  await nav(page, "Weather").click();
  await expect(
    page.getByRole("heading", { name: "Hourly outlook", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/arrow points towards the direction wind comes from/),
  ).toBeVisible();
  await page
    .getByRole("combobox", { name: "Chart metric", exact: true })
    .selectOption("gusts");
  await page
    .getByRole("slider", { name: "Forecast hour", exact: true })
    .fill("12");
  await expect(page.locator(".chart-readout")).toContainText("25 km/h");
  await expect(page.locator(".daily-row")).toHaveCount(7);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await nav(page, "Weather").click();
  await expect(
    page.getByRole("heading", { name: "Hourly outlook", exact: true }),
  ).toBeVisible();
  await expect(
    page.locator(".source-status .status-badge").first(),
  ).toContainText("offline");
});
