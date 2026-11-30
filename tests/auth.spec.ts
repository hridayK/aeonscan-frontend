import { expect, test } from "@playwright/test"

import { admin, login } from "./utils"

test("admin logs in and reaches the warehouse map", async ({ page }) => {
  await login(page, admin)

  await expect(page.getByRole("heading", { name: "Warehouse Map" })).toBeVisible()
  // The user chip shows the signed-in identity.
  await expect(page.getByText(admin.username)).toBeVisible()
})

test("login fails with a wrong password", async ({ page }) => {
  await page.goto("/login")
  await page.locator('input[autocomplete="username"]').fill(admin.username)
  await page.locator('input[autocomplete="current-password"]').fill("definitely-wrong")
  await page.getByRole("button", { name: "Log in" }).click()

  await expect(page.getByRole("alert")).toContainText("Login failed")
})
