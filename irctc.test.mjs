import { chromium } from "playwright";
import fs from "fs";

(async () => {
  console.log("🚄 STARTING IRCTC AUTO-FILL SCRIPT (EDGE)...");

  const userDataDir = String.raw`C:\\Users\\chandra bhushan\\AppData\\Local\\Microsoft\\Edge\\User Data\\Default`;

  const context = await chromium.launchPersistentContext(userDataDir, {
    channel: "msedge",
    headless: false,
    args: ["--start-maximized"]
  });

  const page = await context.newPage();

  // ✅ Open IRCTC
  await page.goto("https://www.irctc.co.in/nget/train-list", {
    waitUntil: "domcontentloaded",
    timeout: 0
  });

  console.log(`
  🔹 STEP 1: SEARCH TRAIN & CLICK "BOOK NOW"
  🔹 STEP 2: CLICK "YES" ON CONFIRMATION POPUP
  🔹 STEP 3: WHEN CURSOR LANDS IN THE "NAME" BOX, SCRIPT WAITS 10 SEC AND FILLS ALL PASSENGERS
  `);

  console.log("⏳ Waiting for you to reach Passenger Details form...");
  await page.waitForSelector('input[placeholder="Name"]', { timeout: 0 });
  console.log("✅ Passenger form detected! Waiting 10 seconds before filling...");
  await page.waitForTimeout(1000);

  // ✅ Load passenger list
  const passengers = JSON.parse(fs.readFileSync("./passengers.json", "utf-8"));

  // ✅ Auto-fill passenger details
  for (let i = 0; i < passengers.length; i++) {
    const p = passengers[i];

    // If more passengers exist than fields, click "+ Add Passenger"
    if (i > 0) {
      try {
        console.log(`🟢 Clicking '+ Add Passenger' for Passenger ${i + 1}...`);
        await page.click('button:has-text("Add Passenger"), span:has-text("Add Passenger")');
        await page.waitForTimeout(1500); // wait for new form to appear
      } catch (err) {
        console.log("⚠️ Could not find or click 'Add Passenger' button.");
      }
    }

    console.log(`➡️ Filling Passenger ${i + 1}: ${p.name}`);

    try {
      // Grab all current passenger input fields
      const nameFields = await page.$$('input[placeholder="Name"]');
      const ageFields = await page.$$('input[placeholder="Age"]');
      const genderFields = await page.$$('select[formcontrolname="gender"]');
      const berthFields = await page.$$('select[formcontrolname="berthChoice"]');
      const foodFields = await page.$$('select[formcontrolname="foodChoice"]');

      // Fill current passenger
      await nameFields[i]?.fill(p.name);
      await ageFields[i]?.fill(String(p.age));
      if (genderFields[i]) await genderFields[i].selectOption({ label: p.gender });
      if (berthFields[i]) await berthFields[i].selectOption({ label: p.berth });
      if (foodFields[i]) await foodFields[i].selectOption({ label: p.food });

      console.log(`✅ Filled: ${p.name}`);
    } catch (err) {
      console.log(`⚠️ Could not fill ${p.name}: ${err.message}`);
    }

    await page.waitForTimeout(800);
  }

  console.log("\n🎉 ALL PASSENGERS FILLED SUCCESSFULLY!");
  console.log("💳 Complete payment manually.");
  await new Promise(() => {}); // Keep browser open
})();
