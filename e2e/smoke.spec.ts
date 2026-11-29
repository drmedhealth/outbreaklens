import { expect, test } from "@playwright/test";

import { useCdcFixtures } from "./cdc-fixtures";

test.describe("OutbreakLens smoke", () => {
  test("home shows the hero, live snapshot and map links", async ({ page }) => {
    const unexpected: string[] = [];
    await useCdcFixtures(page, unexpected);
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1 })).toContainText("in plain language");
    await expect(page.getByRole("link", { name: "Support" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Star on GitHub/ }).first()).toBeVisible();
    await expect(page.getByText("Developed by")).toContainText("Dr. Nilesh Panchal");

    // Live national card and map, fed by fixtures.
    await expect(page.getByText("US wastewater this week")).toBeVisible();
    await expect(page.getByRole("link", { name: /^California: / })).toBeVisible();
    await expect(page.getByText(/states and territories reported/)).toBeVisible();

    expect(unexpected).toEqual([]);
  });

  test("state page renders the summary, trend chart and data table from fixtures", async ({
    page,
  }) => {
    const unexpected: string[] = [];
    await useCdcFixtures(page, unexpected);
    await page.goto("/state/ca");

    await expect(page.getByRole("heading", { level: 1, name: "California" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /This week in California/ })).toBeVisible();
    await expect(
      page.getByText(/Wastewater viral activity for COVID-19 in California is/),
    ).toBeVisible();
    await expect(page.getByText("Live from data.cdc.gov")).toBeVisible();
    await expect(page.getByText("not medical advice").first()).toBeVisible();

    // Accessible chart: keyboard slider plus a data table.
    const chart = page.getByRole("slider").first();
    await chart.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(chart).toHaveAttribute("aria-valuetext", /Week ending/);
    await page.locator("summary", { hasText: "Data table" }).first().click();
    await expect(page.getByRole("table").first()).toBeVisible();

    // Switching the virus keeps working.
    await page.getByRole("button", { name: "RSV" }).first().click();
    await expect(page.getByRole("button", { name: "RSV" }).first()).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // County picker is filled from CDC data.
    await expect(page.getByRole("link", { name: "Los Angeles County" })).toBeVisible();
    expect(unexpected).toEqual([]);
  });

  test("falls back to the saved snapshot when CDC is unreachable", async ({ page }) => {
    await page.route("https://data.cdc.gov/**", (route) => route.abort());
    await page.goto("/state/ca");
    await expect(page.getByText(/last weekly snapshot saved by OutbreakLens/)).toBeVisible();
    await expect(page.getByRole("heading", { name: /This week in California/ })).toBeVisible();
  });

  test("embed builder produces a snippet and a live widget preview", async ({ page }) => {
    const unexpected: string[] = [];
    await useCdcFixtures(page, unexpected);
    await page.goto("/embed?place=CA:Los%20Angeles");

    const code = page.locator("pre code");
    await expect(code).toContainText("/embed/outbreaklens.js");
    await expect(code).toContainText('place="CA:Los Angeles"');

    await page.getByRole("checkbox", { name: "RSV" }).click();
    await expect(code).toContainText('pathogens="covid,flu"');
    await page.getByRole("radio", { name: "Dark", exact: true }).click();
    await expect(code).toContainText('theme="dark"');

    // The widget renders from the pre-generated snapshot inside its Shadow DOM.
    const widget = page.locator("outbreak-lens");
    await expect(widget.getByRole("heading", { name: "Los Angeles County, CA" })).toBeVisible();
    await expect(widget.getByText("COVID-19", { exact: true })).toBeVisible();
    await expect(widget.getByText(/not medical advice/)).toBeVisible();

    await page.getByRole("radio", { name: "iframe" }).click();
    await expect(code).toContainText("<iframe");
    expect(unexpected).toEqual([]);
  });
});
