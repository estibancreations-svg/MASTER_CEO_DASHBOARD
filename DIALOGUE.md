# Dialogue Desk · 2 December 2026

Local single-operator pilot. No Supabase changes, credentials in the browser, automatic purchases or publishing. File hashes catch accidental substitution. Decisions are editable and board IDs are manual. Do not treat these as authenticated approvals. Use only trusted media, trusted manifests and a private directory outside git. No minors or unauthorized likenesses.

## Run

Open public/dialogue.html from this branch in a secure browser or use the identical Prime page. Use Python 3, FFmpeg with libx264 and ffprobe. In a new folder save shot.json and its original files. Reserve raw.mp4 and take.mp4 for outputs. Run each command below as arguments to `python /absolute/path/to/dialogue.py`.

1. Run `check`. Review the actual files. Portrait should include hands for gestures. Align actor and final WAV from frame zero. Runway follows the performance, not direction text.
2. Choose one route.
   - Runway API requires a funded developer account and RUNWAY_API_ACCESS in the worker environment only. Check current pricing and set a provider spend limit. Estimate assumes 5 credits/s rounded up and is not a provider-enforced cap. Input JPEG and MP4 each ≤3.5 MB. Run `submit HASH ESTIMATE` using the printed values. Then run `collect` until succeeded or terminal failure. If submission times out, reconcile in the provider account before any new attempt. The marker blocks repeat submits in this folder only.
   - For Wan, provision trusted reviewed upstream code, dependencies and weights separately. In that environment run `wan /path/to/Wan2.2 /path/to/Wan2.2-S2V-14B`. Follow upstream GPU requirements. No automatic model downloads by this wrapper.
   - To use an existing studio export without an API, select Wan for portrait and voice inputs, save the already synchronized result as raw.mp4 and run `import`. The receipt labels the engine unverified. Record actual engine and source in review notes. This route cannot animate a silent mouth.
3. Worker replaces all sound with the supplied WAV encoded as AAC. It trims to the voice, pads up to frame boundaries and fits landscape 720p25. No music or ambience. Open receipt.json and take.mp4 in CEO review. Inspect mouth closures on M/B/P at beginning, middle and end, pauses, hand motion and identity. Save decision.json in that take folder.
4. From an empty output folder run `assemble /path/to/take1 /path/to/take2` in story order. Require master.json and review master.mp4 including every join before delivery. Keep failed outputs quarantined. Never reuse a take folder for revisions.

## Capability map and boundaries

Public product families, not private implementation. [Higgsfield catalog](https://higgsfield.ai/) and [audio guide](https://higgsfield.ai/creator-hub/help-center/ai-models/how-do-i-use-lipsync-voiceover-and-aspect-ratios).

| Family | Mechanism and Estiban destination | Integration status |
|---|---|---|
| Supercomputer and MCP | Agent plans and calls media tools. Route future proposals through THELMA and owner budgets. | No automated delegation |
| Image, identity, fashion, influencer, swap | Reference generation and edits feed DESIGN_STUDIO and Cast, Detail and 32-view boards. | Version references entered manually |
| Cinema and video | Text, stills and motion references drive shots. Preserve camera, location and continuity metadata in Prime. | Performance only |
| Voice, translation, joint audio/video | Generate or dub before locking the voice. Joint generation may change delivery. | WAV import only |
| Speaking portraits and gestures | [Act-Two](https://dev.runwayml.com/endpoints/character_performance) transfers acting. [Wan S2V](https://huggingface.co/Wan-AI/Wan2.2-S2V-14B) animates from speech. | Adapters unverified live |
| Existing footage repair | [MuseTalk](https://github.com/TMElyralab/MuseTalk) edits the mouth. Preserve the original gesture. | Candidate only |
| Editing Room, variants, inpainting, upscale | Generate alternate takes and finish after approval. | Local FFmpeg normalization and assembly only |
| Ads, property, shorts, explainers | Templates, product references and cutdowns belong in CMS campaigns and distribution review. | No equivalent templates added |
| Community, learning, contests | External discovery and education | Outside pilot |

[Higgsfield client](https://github.com/higgsfield-ai/higgsfield-client) accesses a service. Its license does not grant model weights or guarantee studio endpoint availability. Review each upstream code, weight, dependency, input and distribution license before commercialization.

## Release gate

Run python dialogue_smoke.py and python dialogue_test.py (Playwright and Chromium), plus existing npm run quality in both repos. Require green checks on both final SHAs, hosted iPad review, real adult performance evidence and master playback. Before unattended use add authenticated jobs through the approved orchestration boundary, durable spend reservations, private asset storage, board version lookups, revocation and owner approval records. Bind approved takes to vw_generations and vw_assets before using the existing hosted assembler. Its optional audio mapping and stream copy do not enforce this pilot's timing or review checks. Keep publishing disabled.
