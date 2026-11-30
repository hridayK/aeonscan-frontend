import { expect, test } from "@playwright/test"

import { admin, auditor, login, technician } from "./utils"

test("auditor is read-only and sees the dashboard but not users", async ({ page }) => {
  await login(page, auditor)

  await expect(page.getByText(/Read-only/)).toBeVisible()
  await expect(page.getByRole("link", { name: "Dashboard" })).toBeVisible()
  await expect(page.getByRole("link", { name: "Users" })).toHaveCount(0)
})

test("technician can operate but sees no dashboard or users", async ({ page }) => {
  await login(page, technician)

  await expect(page.getByText(/Click a free location/)).toBeVisible()
  await expect(page.getByRole("link", { name: "Dashboard" })).toHaveCount(0)
  await expect(page.getByRole("link", { name: "Users" })).toHaveCount(0)
})

test("admin sees the users administration link", async ({ page }) => {
  await login(page, admin)

  await expect(page.getByRole("link", { name: "Users" })).toBeVisible()
})
