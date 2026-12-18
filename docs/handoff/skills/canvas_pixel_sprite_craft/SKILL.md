# Canvas Pixel Sprite Craft

## Start from the models the game already draws

- Read the existing drawing code before designing a sprite or icon. Copy its grid size, outline weight, palette ramps, layer order and placement anchors so the new art is reproducible by the same renderer instead of being a detailed picture the game cannot redraw.

- Reject both extremes early. Detail that disappears at the in-game size and a simplified shape that loses the item identity both fail, so judge every draft at the exact size and scale the player sees, then zoom only to inspect defects.

- Give each set or family a distinct silhouette before adding shading. Recoloring one shape makes items and creatures read as copies, and a weapon needs a blade, guard and grip that cannot be mistaken for a candle, wand or flame at a glance.

- Shade with a short hue-shifted ramp, typically a dark outline plus three or four tones: rotate hue as the ramp lightens toward yellow and darkens toward purple/blue, peak saturation mid-ramp, and never max saturation and brightness on the same swatch. A straight ramp that only changes brightness reads muddy and will not harmonize with neighboring ramps. Judge the sprite in grayscale too — value carries the read, hue carries the mood. Put the lightest tone where the form turns toward the light and reserve the brightest pixel for a short edge or point, not a filled block.

## Animate limbs in the state the player lives in

- Articulate limbs, wings, jaws or appendages according to the creature anatomy in every sustained state. Translating or rocking the whole body reads as swaying, and in December 2026 a monster whose telegraph was one static pose looked frozen during the whole player choice phase even though its contact sheet moved.

- Prove animation inside the real encounter or scene, in the phase where the player spends time choosing or waiting. A contact sheet, prototype page or idle loop cannot prove the battle, dialogue or exploration state animates.

- Measure change by body region across frames when claiming movement. Require the limb regions themselves to differ between poses, because a whole sprite pixel difference can pass on body translation alone.

- Vary the motion itself between characters who share a scene, not only their phase. Different gesture, amplitude and cadence per character prevent the synchronized chorus effect, while bosses and elites earn presence through slower weight, aura and phase transitions rather than faster shaking.

- Keep equipment and appearance layers attached to the moving pose. A walk or telegraph cycle that drops the equipped weapon, armor or class marks is unfinished even when the base body animates well.

- Timing is half the animation: hold extreme poses longer, move fast through the middle, and vary frame durations in any loop. Enemy anticipation is gameplay information — long, silhouette-distinct, readable at phone scale; player anticipation is input lag — keep it to a frame or none, and put the weight in follow-through and recovery instead.
- Let secondary parts lag: hair, cape, tail and weapon tip trail the body by a frame or two and settle after it stops. Check the loop seam over ten straight cycles; the last frame must lead into the first, not repeat it.

## Name the defect before fixing it

- Reject banding (same-width color rows hugging a curve), pillow shading (darkening inward from every outline), mixels (mixed pixel sizes from transforms or rotation), dithering inside small sprites where it reads as noise, and light anti-aliasing on the outer contour over unknown backgrounds. Prove the sprite over the lightest and darkest real biome, not only on transparency.
- Never encode rarity, danger or state by color alone: pair aura color with shape, icon, label or motion so the read survives color blindness and sunlight.

## Place equipment on the body, not over it

- Model placement on the real character mannequin with its anatomical landmarks before drawing the item layer. Keep the face readable, seat helmets and armor on the head and torso they belong to, and offset a held weapon from the body so the hand and grip read as holding it.

- Show every equipment draft three ways before asking for approval. Present the icon alone, the item equipped on the character at phone scale, and a zoom for pixel defects, because an icon that reads in a grid can still cover the face or vanish on the body.

- Treat aura and rarity effects as emitted energy with depth, not as a flat outline or literal flames unless flames were asked for. Layer a soft outer falloff, a brighter inner body and sparse rising motes behind and partly in front of the item, and confine strong auras to the rarity tiers the design reserves them for.

## Edit sprite code against the file as it stands

- Re-read the exact lines you are about to edit and copy anchor strings from the current file, never from memory of an earlier version. In December 2026 seven edits failed on desynchronized anchors before re-editing with the real strings from the file succeeded.

- Re-read after each successful edit in the same function before anchoring the next one. A landed edit shifts offsets and can rewrite the very lines the next anchor was copied from.

## Keep text sharp over pixel art

- Draw names, markers, arrows and floating numbers after the pixel scene is blitted, at the backing store resolution of the device. Text drawn into the small offscreen scene and upscaled with the sprites stays blurry no matter how crisp the pixel art is.

- Cap the device pixel ratio for the text and scene backing store with a measured area budget, and keep integer scaling plus pixelated rendering for the sprite layer itself. Verify the result in a phone-sized capture, since a desktop screenshot hides the blur the player reported.

- Set `imageSmoothingEnabled = false` explicitly on every context that scales pixel art — the Canvas default smooths and blurs — and re-apply it after any canvas resize, which resets context state.

## Generate VFX from the procedural reference, then draw by code

- Use the PixelGridMaker procedural VFX generator (https://pixelgridmaker.com/pixel-art-vfx-generator, powered by the MIT-licensed patch-gg/pixelfx engine, 42 representative effects across 21 categories in the hub; the full 244-effect catalog lives in the library and its category packs) as the starting point for new effects, per Christyan's instruction on 2026-12-17. Pick the category, swap color ramps, reroll seeds and scrub timing there to find the effect's palette, shape language and rhythm before writing game code.
- Export a GIF or sprite sheet from the generator only as a look-round reference to judge at phone scale. The shipped effect is re-implemented by code in the game's own Canvas particle/effect system, matching the soft identity and respecting reduce-motion and reduce-flashes settings; importing the exported sheet as a game asset breaks the own-assets, code-drawn, self-contained build rule and needs Christyan's explicit approval for that effect.
- Record the chosen recipe (effect name, ramp, seed, timing) next to the implementation so the reference can be regenerated. The 20-effect PixelFX selection for Lua Sangrenta in the goal files is the worked example of this flow.

## Juice transforms on top of articulated poses, never instead of them

- Use SpriteJuice Studio (https://garygu.itch.io/spritejuice-studio, per Christyan on 2026-12-17) as a reference for procedural juice recipes on a static sprite: the free demo previews all 12 animations and exports starter sheets; full exports (master sheet, GIF, engine formats, hitboxes) are the paid Pro edition. Buying Pro is a paid service and needs Christyan's explicit approval; the free demo preview and its limited export are enough for look rounds. A permissive export license is never Christyan's approval to import an asset.
- These recipes are whole-sprite transforms — squash, stretch, lunge, shake, flash, dissolve. Layer them on top of articulated limb animation as impact juice; never let them replace articulation, because whole-body motion alone reads as swaying, which Christyan rejected twice in December 2026.
- Prototype timing and amplitude in the studio or from its recipe descriptions, then implement the transform by code in the game's renderer with bottom-center ground anchoring, respecting reduce-motion and reduce-flashes. Exported sheets are look-round references only, under the same own-assets rule as VFX sheets.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Alternatives for better results

- Prototype one representative per anatomy family first, such as humanoid, quadruped, flying and amorphous, and get the motion language approved before covering the full roster. A rejected cycle then costs one sprite instead of the whole roster.

- Borrow method from a pixel art skill or reference without swapping the game renderer. Changing engines to gain an effect risks every existing sprite, while pose keyframes, palette discipline and look rounds transfer to Canvas 2D directly.
