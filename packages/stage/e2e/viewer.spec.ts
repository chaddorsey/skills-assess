// The clip viewer page (plan Unit FR-B5, test-page/viewer.html): for each of
// the five characters, the clip list is the character's clip manifest, playing
// and seeking moves a bone, the turntable moves the head on screen, and no
// request leaves localhost (the network guard in tools/e2e/fixtures also
// fails the test on any). One page load per character.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "../../../tools/e2e/fixtures";
import { MIRRORED_CLIPS, mirrorName } from "../src/family-character";

const ASSETS = fileURLToPath(new URL("../../../assets/", import.meta.url));
const CHARACTERS: Record<string, string> = {
  hazbot: `${ASSETS}hazbot/clips.json`,
  mannequin: `${ASSETS}family/mannequin/clips.json`,
  chick: `${ASSETS}family/chick/clips.json`,
  crocodile: `${ASSETS}family/crocodile/clips.json`,
  rabbit: `${ASSETS}family/rabbit/clips.json`,
  // The owl (docs/completion/034-OWL.md).
  owl: `${ASSETS}family/owl/clips.json`,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Handle = any;

// Loading a family character and mirroring its clips under SwiftShader takes
// close to the 60 s default on a busy machine (2026-11-30: crocodile and rabbit
// timed out at load ~28, passed alone in ~60 s); same allowance as family.spec.ts.
test.describe.configure({ timeout: 180_000 });

for (const [id, clipsPath] of Object.entries(CHARACTERS)) {
  test(`viewer: ${id}`, async ({ page }) => {
    const errors: string[] = [];
    const requests: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("request", (r) => requests.push(r.url()));
    await page.goto(`/viewer.html?character=${id}`);
    await page.waitForFunction(() => (window as Handle).__viewer?.ready === true);

    // the clip list is the character's clip manifest, exactly, plus for a family
    // character the right-hand forms FamilyCharacter mirrors at load (owner
    // decision FR-4, plan "Family-ready pass")
    const manifestClips = (JSON.parse(readFileSync(clipsPath, "utf8")) as { name: string }[]).map((c) => c.name);
    const mirrors = id === "hazbot" ? [] : MIRRORED_CLIPS.filter((n) => manifestClips.includes(n)).map(mirrorName);
    const expected = [...manifestClips, ...mirrors];
    expect(await page.evaluate(() => (window as Handle).__viewer.character)).toBe(id);
    expect(await page.evaluate(() => (window as Handle).__viewer.clips)).toEqual(expected);
    expect(await page.locator("#clips button").count()).toBe(expected.length);

    // playing and seeking a clip moves a bone
    const moved = await page.evaluate(() => {
      const v = (window as Handle).__viewer;
      v.play("celebrate");
      v.seek(0);
      const a: number[] = v.boneWorld("hand_R");
      v.seek(0.8);
      const b: number[] = v.boneWorld("hand_R");
      return Math.max(...a.map((x, i) => Math.abs(x - b[i]!)));
    });
    expect(moved).toBeGreaterThan(1e-3);

    // the turntable moves the head on screen, measured at the head's off-axis eye_L bone
    // (the head bone itself sits on the turn axis for most characters, so yaw cannot move it)
    const heads = await page.evaluate(() => {
      const v = (window as Handle).__viewer;
      v.play("idle");
      v.seek(0);
      v.setYaw(0);
      const a = v.project("eye_L");
      v.setYaw(90);
      const b = v.project("eye_L");
      return { a, b };
    });
    expect(Math.hypot(heads.a.x - heads.b.x, heads.a.y - heads.b.y)).toBeGreaterThan(0.5);

    expect(errors).toEqual([]);
    for (const url of requests) expect(new URL(url).hostname, url).toBe("localhost");
  });
}
