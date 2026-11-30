import { expect, test } from "@playwright/test"

import { auditor, login } from "./utils"

test("auditor dashboard shows stats, chart, and events", async ({ page }) => {
  await login(page, auditor)
  await page.getByRole("link", { name: "Dashboard" }).click()

  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  await expect(page.getByText("Warehouse occupancy and pallet activity")).toBeVisible()

  // Stat cards.
  const statCards = page.getByRole("region", { name: "Current occupancy" })
  await expect(statCards.getByText("Occupied", { exact: true })).toBeVisible()
  await expect(statCards.getByText("Free", { exact: true })).toBeVisible()
  await expect(statCards.getByText("Capacity", { exact: true })).toBeVisible()

  // Seven-day chart.
  await expect(
    page.getByRole("img", { name: /Occupied and free storage over the past seven days/ }),
  ).toBeVisible()

  // Events audit trail.
  await expect(page.getByRole("heading", { name: "Pallet events" })).toBeVisible()
})
