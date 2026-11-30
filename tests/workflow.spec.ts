import { expect, test } from "@playwright/test"

import { login, technician } from "./utils"

test("technician loads then unloads a pallet", async ({ page }) => {
  await login(page, technician)

  // Pick a free storage cell and remember its grid id.
  const freeCell = page.getByRole("gridcell", { name: /empty/ }).first()
  const gridId = await freeCell.getAttribute("data-grid-id")
  expect(gridId).not.toBeNull()

  await freeCell.click()

  // Fill the load dialog (pallet number is auto-generated when blank).
  const loadDialog = page.getByRole("dialog")
  await loadDialog.getByRole("textbox", { name: /Barcode/ }).fill(`BAR-${Date.now()}`)
  await loadDialog.getByRole("textbox", { name: /Item name/ }).fill("Test Widget")
  await loadDialog.getByRole("spinbutton", { name: /Quantity/ }).fill("7")
  await loadDialog.getByRole("button", { name: "Load" }).click()

  // Success toast confirms the load.
  await expect(page.getByRole("status")).toContainText(/loaded/)

  // Wait for the cell to become occupied, then open its details.
  await expect(page.locator(`[data-grid-id="${gridId}"]`)).toHaveAttribute(
    "aria-label",
    /occupied/,
  )
  await page.locator(`[data-grid-id="${gridId}"]`).click()

  // Unload with the two-step confirmation.
  const detailsDialog = page.getByRole("dialog")
  await detailsDialog.getByRole("button", { name: "Unload" }).click()
  await detailsDialog.getByRole("button", { name: "Confirm unload" }).click()

  // Success toast confirms the unload.
  await expect(page.getByRole("status")).toContainText(/unloaded/)
})
