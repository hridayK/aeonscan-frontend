import { expect, test } from "@playwright/test"

import { login, technician } from "./utils"

test("shuttle dialog shows identifier, status, and battery", async ({ page }) => {
  await login(page, technician)
  await page.getByRole("button", { name: "Shuttle" }).click()

  const dialog = page.getByRole("dialog")
  await expect(dialog).toContainText("Shuttle status")
  await expect(dialog).toContainText("Identifier")
  await expect(dialog).toContainText("Battery")

  await dialog.getByRole("button", { name: "Close dialog" }).click()
  await expect(dialog).toHaveCount(0)
})
