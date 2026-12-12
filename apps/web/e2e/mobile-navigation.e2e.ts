import { expect, test } from "@playwright/test";

test.use({
  viewport: { width: 360, height: 640 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: "reduce",
});

test("switches language from the mobile menu without losing the contact draft or anchor", async ({
  page,
}) => {
  await page.goto("/de#contact");
  const name = page.locator('#contact input[name="displayName"]');
  const message = page.locator("#contact textarea");
  await name.fill("Test Person");
  await message.fill("Message entered before switching language");

  const menu = page.locator(".site-header__mobile-menu");
  await menu.locator("summary").tap();
  await page.locator("header summary:visible").first().tap();
  await expect(menu).not.toHaveAttribute("open");
  await page.getByRole("button", { name: "EN", exact: true }).tap();

  await expect(page).toHaveURL(/\/en#contact$/);
  await expect(name).toHaveValue("Test Person");
  await expect(message).toHaveValue(
    "Message entered before switching language",
  );
  await expect(page.locator("#contact")).toBeInViewport();

  const contact = page.locator("#contact");
  const anchorOffset = await contact.evaluate((element) =>
    Number.parseFloat(getComputedStyle(element).scrollMarginTop),
  );
  await expect
    .poll(async () =>
      Math.abs(
        (await contact.evaluate(
          (element) => element.getBoundingClientRect().top,
        )) - anchorOffset,
      ),
    )
    .toBeLessThanOrEqual(2);
});

test("restores the original scroll position when going back from mobile anchors", async ({
  page,
}) => {
  await page.goto("/de");
  const menu = page.locator(".site-header__mobile-menu");
  await menu.locator("summary").tap();
  await menu.locator('a[href="#services"]').tap();
  await expect(page).toHaveURL(/#services$/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(500);
  const servicesScrollY = await page.evaluate(() => scrollY);
  await menu.locator("summary").tap();
  await menu.locator('a[href="#process"]').tap();
  await expect(page).toHaveURL(/#process$/);
  await expect
    .poll(() => page.evaluate(() => scrollY))
    .toBeGreaterThan(servicesScrollY);
  await page.goBack();
  await expect(page).toHaveURL(/#services$/);
  await expect(page.locator("#services")).toBeInViewport();
  await page.goBack();
  await expect(page).toHaveURL(/\/de$/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});
