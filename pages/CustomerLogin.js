const { By, until } = require("selenium-webdriver");

class LoginPage {

    constructor(driver) {

        this.driver = driver;

        // Login fields
        this.email =
            By.css("input[placeholder='Email Address']");

        this.password =
            By.css("input[placeholder='Password']");

        // reCAPTCHA locators
        this.recaptchaIframe =
            By.css("iframe[title='reCAPTCHA'], iframe[src*='recaptcha/api2/anchor']");

        this.recaptchaCheckbox =
            By.id("recaptcha-anchor");

        this.loginButton =
            By.xpath("//button[normalize-space()='Sign In']");

        // Dashboard elements
        this.dashboardWelcome = By.xpath(
            "//*[normalize-space()='Welcome to WCS Express']"
        );

        this.forgotPassword =
            By.xpath("//p[contains(text(),'Forgot password')]");

        this.errorToast =
            By.xpath(
                "//*[contains(text(),'Invalid email or password')]"
            );
    }

    // ==========================================
    // OPEN LOGIN PAGE
    // ==========================================

    async open() {

        await this.driver.get(
            "https://wcscustomerportal.azurewebsites.net/login"
        );

        // Wait until page is completely loaded
        await this.driver.wait(
            async () => {

                const state =
                    await this.driver.executeScript(
                        "return document.readyState;"
                    );

                return state === "complete";

            },
            30000
        );

        // Give React time to finish rendering
        await this.driver.sleep(1000);
    }

    // ==========================================
    // FIND VISIBLE + ENABLED ELEMENT
    // ==========================================

    async findInteractable(locator, timeout = 20000) {

        return await this.driver.wait(
            async () => {

                const elements =
                    await this.driver.findElements(locator);

                for (const element of elements) {

                    try {

                        const displayed =
                            await element.isDisplayed();

                        const enabled =
                            await element.isEnabled();

                        if (displayed && enabled) {
                            return element;
                        }

                    } catch (e) {
                        // Element may have been replaced by React
                    }
                }

                return false;

            },
            timeout
        );
    }

    // ==========================================
    // ENTER EMAIL
    // ==========================================

    async enterEmail(email) {

        console.log("Entering Email...");

        const textbox =
            await this.findInteractable(
                this.email,
                20000
            );

        // Scroll input into view
        await this.driver.executeScript(
            `
            arguments[0].scrollIntoView({
                block: "center",
                inline: "center"
            });
            `,
            textbox
        );

        await this.driver.sleep(300);

        // Try normal Selenium interaction first
        try {

            await textbox.click();

            await textbox.clear();

            await textbox.sendKeys(email);

        } catch (error) {

            console.log(
                "Normal email interaction failed."
            );

            console.log(
                "Using React-compatible JavaScript input..."
            );

            // React-compatible native value setter
            await this.driver.executeScript(
                `
                const input = arguments[0];
                const value = arguments[1];

                const setter =
                    Object.getOwnPropertyDescriptor(
                        HTMLInputElement.prototype,
                        "value"
                    ).set;

                setter.call(input, value);

                input.dispatchEvent(
                    new Event("input", {
                        bubbles: true
                    })
                );

                input.dispatchEvent(
                    new Event("change", {
                        bubbles: true
                    })
                );

                input.focus();
                `,
                textbox,
                email
            );
        }

        // Verify email was entered
        await this.driver.wait(
            async () => {

                try {

                    const value =
                        await textbox.getAttribute("value");

                    return value === email;

                } catch (e) {

                    return false;
                }

            },
            10000
        );

        console.log("✓ Email entered");
    }

    // ==========================================
    // ENTER PASSWORD
    // ==========================================

    async enterPassword(password) {

        console.log("Entering Password...");

        const textbox =
            await this.findInteractable(
                this.password,
                20000
            );

        await this.driver.executeScript(
            `
            arguments[0].scrollIntoView({
                block: "center",
                inline: "center"
            });
            `,
            textbox
        );

        await this.driver.sleep(300);

        try {

            await textbox.click();

            await textbox.clear();

            await textbox.sendKeys(password);

        } catch (error) {

            console.log(
                "Normal password interaction failed."
            );

            console.log(
                "Using React-compatible JavaScript input..."
            );

            await this.driver.executeScript(
                `
                const input = arguments[0];
                const value = arguments[1];

                const setter =
                    Object.getOwnPropertyDescriptor(
                        HTMLInputElement.prototype,
                        "value"
                    ).set;

                setter.call(input, value);

                input.dispatchEvent(
                    new Event("input", {
                        bubbles: true
                    })
                );

                input.dispatchEvent(
                    new Event("change", {
                        bubbles: true
                    })
                );

                input.focus();
                `,
                textbox,
                password
            );
        }

        // Verify password was entered
        await this.driver.wait(
            async () => {

                try {

                    const value =
                        await textbox.getAttribute("value");

                    return value === password;

                } catch (e) {

                    return false;
                }

            },
            10000
        );

        console.log("✓ Password entered");
    }

    // ==========================================
    // CLICK "I'M NOT A ROBOT" CHECKBOX
    // ==========================================

    async clickCaptchaCheckbox() {

        console.log("Clicking 'I'm not a robot' checkbox...");

        try {

            // 1. Find the visible reCAPTCHA iframe and scroll it into view
            const iframe =
                await this.findInteractable(
                    this.recaptchaIframe,
                    20000
                );

            await this.driver.executeScript(
                `
                arguments[0].scrollIntoView({
                    block: "center",
                    inline: "center"
                });
                `,
                iframe
            );

            await this.driver.sleep(300);

            // 2. Switch into the reCAPTCHA iframe
            await this.driver.switchTo().frame(iframe);

            // 3. Locate and click the checkbox
            const checkbox =
                await this.driver.wait(
                    until.elementLocated(
                        this.recaptchaCheckbox
                    ),
                    10000
                );

            await this.driver.wait(
                until.elementIsVisible(checkbox),
                10000
            );

            try {

                await checkbox.click();

            } catch (error) {

                console.log(
                    "Normal checkbox click failed. Using JavaScript click..."
                );

                await this.driver.executeScript(
                    "arguments[0].click();",
                    checkbox
                );
            }

            console.log("✓ 'I'm not a robot' checkbox clicked");

        } finally {

            // 4. Always switch back to the main document context
            await this.driver.switchTo().defaultContent();
        }
    }

    // ==========================================
    // WAIT UNTIL CAPTCHA IS SOLVED
    // ==========================================

    async waitForCaptchaSolved(timeout = 180000) {

        console.log("--------------------------------");
        console.log("Waiting for CAPTCHA verification...");
        console.log("--------------------------------");

        await this.driver.wait(
            async () => {

                try {

                    const captchaSolved =
                        await this.driver.executeScript(() => {

                            // Google reCAPTCHA
                            const googleCaptcha =
                                document.querySelector(
                                    'textarea[name="g-recaptcha-response"]'
                                );

                            if (
                                googleCaptcha &&
                                googleCaptcha.value.trim().length > 0
                            ) {
                                return true;
                            }

                            // hCaptcha
                            const hCaptcha =
                                document.querySelector(
                                    'textarea[name="h-captcha-response"]'
                                );

                            if (
                                hCaptcha &&
                                hCaptcha.value.trim().length > 0
                            ) {
                                return true;
                            }

                            // Cloudflare Turnstile
                            const turnstile =
                                document.querySelector(
                                    'input[name="cf-turnstile-response"]'
                                );

                            if (
                                turnstile &&
                                turnstile.value.trim().length > 0
                            ) {
                                return true;
                            }

                            return false;
                        });

                    if (captchaSolved) {

                        console.log(
                            "✓ CAPTCHA solved successfully."
                        );

                        return true;
                    }

                    return false;

                } catch (error) {

                    return false;
                }

            },
            timeout,
            "CAPTCHA was not solved within the allowed time."
        );

        console.log("✓ CAPTCHA verification detected.");
    }

    // ==========================================
    // CLICK SIGN IN
    // ==========================================

    async clickLogin() {

        console.log("Clicking Sign In...");

        const button =
            await this.findInteractable(
                this.loginButton,
                20000
            );

        await this.driver.executeScript(
            `
            arguments[0].scrollIntoView({
                block: "center",
                inline: "center"
            });
            `,
            button
        );

        await this.driver.sleep(300);

        try {

            await button.click();

        } catch (error) {

            console.log(
                "Normal Sign In click failed."
            );

            console.log(
                "Using JavaScript click..."
            );

            await this.driver.executeScript(
                "arguments[0].click();",
                button
            );
        }
    }

    // ==========================================
    // LOGIN
    // ==========================================

    async login(email, password) {

        // Enter email
        await this.enterEmail(email);

        // Enter password
        await this.enterPassword(password);

        // Click "I'm not a robot" checkbox
        await this.clickCaptchaCheckbox();

        // Wait for CAPTCHA verification to complete
        await this.waitForCaptchaSolved(180000);

        // Automatically click Sign In after CAPTCHA
        console.log(
            "CAPTCHA completed. Clicking Sign In..."
        );

        await this.clickLogin();

        // Wait until dashboard is loaded
        await this.driver.wait(
            async () => {

                const url =
                    await this.driver.getCurrentUrl();

                return (
                    url ===
                    "https://wcscustomerportal.azurewebsites.net/"
                );

            },
            30000,
            "Dashboard did not load after login."
        );

        console.log("Login Successful");
    }

    // ==========================================
    // VERIFY DASHBOARD
    // ==========================================

    async waitForDashboard(timeout = 30000) {

        console.log(
            "Waiting for WCS Express dashboard..."
        );

        // Wait for dashboard URL
        await this.driver.wait(
            until.urlIs(
                "https://wcscustomerportal.azurewebsites.net/"
            ),
            timeout
        );

        console.log("✓ Dashboard URL detected.");

        // Verify dashboard text
        const dashboardElement =
            await this.driver.wait(
                until.elementLocated(
                    this.dashboardWelcome
                ),
                timeout
            );

        await this.driver.wait(
            until.elementIsVisible(dashboardElement),
            timeout
        );

        console.log(
            "✓ WCS Express dashboard is displayed."
        );

        return dashboardElement;
    }

    // ==========================================
    // ERROR MESSAGE
    // ==========================================

    async getErrorMessage() {

        const error =
            await this.driver.wait(
                until.elementLocated(
                    this.errorToast
                ),
                10000
            );

        return await error.getText();
    }
}

module.exports = LoginPage;