Project: LoomClip  
One-liner: A creator-first short-video platform on Movement testnet where Privy and native wallets fund yield, boost, and sponsorship flows with MOVE, plus on-chain receipts and a live activity ledger.

## 1. For You Feed (Consumer UX First)
- **URL:** /
- **Shot:** Vertical autoplay feed with “For You” selected, right-rail actions (Like/Comment/Share), and visible “Sponsor”/“Boost” CTAs on each clip card.
- **Steps:**
  1. **Current page:** New browser tab, confirm the tab is open and idle.
  2. **Navigate:** Open URL directly: `/` → lands on `/`, confirm “For You” is selected and a clip is autoplaying.
  3. **Action:** **Current page:** `/`, scroll one clip down, confirm the next clip autoplays and the creator handle changes.
  4. **Action:** **Current page:** `/`, click “❤ Like” on the right rail, confirm the icon toggles and the count increments.
  5. **Action:** **Current page:** `/`, pause on the clip CTA area, confirm “Sponsor” and “Boost” actions are visible on the clip UI.
  6. **Verify on-screen:** **Current page:** `/`, confirm autoplay, creator handle, and “For You” selected are visible.
- **Voiceover:**
  > "Use the Connect Wallet button to choose Privy or a native Movement wallet, then jump into the consumer-first feed where every clip can be boosted or sponsored with MOVE."

## 2. Post Detail + Comments (Social Proof Loop)
- **URL:** /post/[postId]/[userId]
- **Shot:** Clip detail view with comments panel, comment input, and visible “Sponsor” entry point.
- **Steps:**
  1. **Current page:** `/`, confirm a clip is visible.
  2. **Navigate:** **Current page:** `/`, click “💬 Comments” → lands on `/post/[postId]/[userId]`, confirm a “Comments” heading/panel is visible.
  3. **Action:** **Current page:** `/post/[postId]/[userId]`, click the input labeled “Add a comment”, confirm cursor is active.
  4. **Enter values:**
     - Add a comment = `[COMMENT_TEXT="Sponsoring this clip on Movement 🔥"]`
  5. Click **Post**, wait for the comment to appear in the list.
  6. **Verify on-screen:** **Current page:** `/post/[postId]/[userId]`, confirm the new comment row appears with your identity.
- **Voiceover:**
  > “I comment because this is the RealFi story: sponsorships are explicit transfers with auditable receipts and clear terms.”

## 3. Creator Profile + Following Feed (Creator Surface + Retention)
- **URL:** /profile/[id] → /following
- **Shot:** Creator header with Follow button, posts grid/list, Boost CTA, and a Following feed filtered to followed creators with “Following” selected.
- **Steps:**
  1. **Current page:** `/post/[postId]/[userId]`, confirm comments are visible.
  2. **Navigate:** **Current page:** `/post/[postId]/[userId]`, click the creator handle → lands on `/profile/[id]`, confirm profile header loads with a “Follow” button.
  3. **Action:** **Current page:** `/profile/[id]`, click **Follow**, confirm it changes to “Following” (or “Unfollow”).
  4. **Action:** **Current page:** `/profile/[id]`, scroll the creator posts and point at the “Boost” call-to-action, confirm multiple posts render and the Boost CTA is visible.
  5. **Navigate:** **Current page:** `/profile/[id]`, click “Following” in the nav → lands on `/following`, confirm the heading/tab shows “Following”.
  6. **Action:** **Current page:** `/following`, scroll one clip down, confirm next clip autoplays from a followed creator.
  7. **Action:** **Current page:** `/following`, click the creator handle on a clip, confirm it matches the creator you followed.
  8. **Action:** **Current page:** `/following`, click browser Back, confirm you return to `/following`.
  9. **Verify on-screen:** **Current page:** `/following`, confirm “Following” tab is active and filtered content is visible.
- **Voiceover:**
  > “I jump from a post to the creator profile, follow them, and then verify their clips show up in the Following feed.”

## 4. Yield Vault (On-chain Vault + Simulated Yield)
- **URL:** /yield
- **Shot:** Yield vault overview panels, vault target card, and the simulation panel showing live accrual.
- **Steps:**
  1. **Current page:** `/following`, confirm your wallet is connected via the global “Connect Wallet” button.
  2. **Navigate:** Open `/yield`, confirm “Yield vault” heading is visible.
  3. **Action:** **Current page:** `/yield`, confirm the “Your position” card shows the app ledger net and the vault withdrawable estimate.
  4. **Action:** **Current page:** `/yield`, click the amount field labeled “Amount (MOVE)”, confirm cursor is active.
  5. **Enter values:**
     - Amount (MOVE) = `[YIELD_MOVE=0.2]`
  6. **Action:** **Current page:** `/yield`, click “Deposit MOVE”, confirm a wallet signing prompt appears.
  7. **Action:** **Current page:** `/yield`, wait for the receipt card and confirm the simulation panel shows the principal, simulated yield earned, and total simulated value ticking up.
  8. **Action:** **Current page:** `/yield`, click “Withdraw MOVE”, withdraw a small amount (e.g. 0.05 MOVE), confirm a wallet signing prompt appears.
  9. **Verify on-screen:** **Current page:** `/yield`, confirm a success state shows a Movement explorer link for the latest transaction.
- **Voiceover:**
  > “This is a savings-style vault: deposit MOVE, then withdraw up to your on-chain position anytime. On testnet, yield is simulated.”

## 5. Creator Directory + Boost Vault (Discovery to Capital)
- **URL:** /creators → /boost/[creatorId]
- **Shot:** Creator directory with Boost actions, then the boost panel with a MOVE transfer.
- **Steps:**
  1. **Current page:** `/yield`, confirm the vault UI is visible.
  2. **Navigate:** **Current page:** `/yield`, click “Explore” → click “Creators” → lands on `/creators`, confirm “Creators” heading is visible.
  3. **Action:** **Current page:** `/creators`, click a creator row labeled “@creator”, confirm it navigates to their profile.
  4. **Action:** **Current page:** `/profile/[id]`, click “Boost”, confirm it navigates to the creator boost vault page.
  5. **Action:** **Current page:** `/boost/[creatorId]`, click the amount field labeled “Amount (MOVE)”, confirm cursor is active.
  6. **Enter values:**
     - Amount (MOVE) = `[BOOST_MOVE=0.2]`
  7. **Action:** **Current page:** `/boost/[creatorId]`, click “Boost with MOVE”, wait for wallet prompt and “Transaction submitted” toast with explorer link.
  8. **Verify on-screen:** **Current page:** `/boost/[creatorId]`, confirm the “Your position” card updates with the new totals and the tx link is visible.
- **Voiceover:**
  > “Boost is creator support in one step: you send MOVE to the boost treasury and it logs a receipt. Boosts are non-refundable on testnet, and they power discovery and leaderboards.”

## 6. Sponsor a Clip (Campaign Terms + MOVE Transfer)
- **URL:** /sponsor/[postId]
- **Shot:** Sponsorship page with clip preview, campaign terms, and “Sponsor with MOVE” CTA.
- **Steps:**
  1. **Current page:** `/boost/[creatorId]`, confirm the Boost UI is visible.
  2. **Navigate:** **Current page:** `/boost/[creatorId]`, click “Explore” → click “Feed” → lands on `/` → click a clip → lands on `/post/[postId]/[userId]`, confirm the clip and actions are visible.
  3. **Navigate:** **Current page:** `/post/[postId]/[userId]`, click “Sponsor” → lands on `/sponsor/[postId]`, confirm “Sponsor” heading and clip preview appear.
  4. **Action:** **Current page:** `/sponsor/[postId]`, in “Campaign terms” fill Sponsor name, Objective, Deliverables, Start date, End date.
  5. **Enter values:**
     - Sponsor name = `[SPONSOR_NAME=Movement Creators Fund]`
     - Objective = `[SPONSOR_OBJECTIVE=Drive Movement Testnet Usage]`
     - Deliverables (one per line)
       - `1x 15s clip featuring the campaign`
       - `1x caption + link in bio`
       - `1x behind the scenes remix`
     - Start date = `[SPONSOR_START_DATE=2026-01-12]`
     - End date = `[SPONSOR_END_DATE=2026-01-19]`
  6. **Action:** **Current page:** `/sponsor/[postId]`, in “Sponsor with MOVE” click input labeled “Amount (MOVE)”, confirm cursor is active.
  7. **Enter values:**
     - Amount (MOVE) = `[SPONSOR_MOVE=0.2]`
  8. **Action:** **Current page:** `/sponsor/[postId]`, confirm the terms hash appears and the protocol fee + net sponsor amount are shown.
  9. **Action:** **Current page:** `/sponsor/[postId]`, click “Sponsor with MOVE”, wait for wallet prompt and “Transaction submitted” state.
  10. **Verify on-screen:** **Current page:** `/sponsor/[postId]`, confirm a success state shows a Movement explorer link and the campaign receipt details.
- **Voiceover:**
  > “Sponsor is a paid campaign: you define the terms, the app generates a terms hash, and you send MOVE. On testnet it’s non-refundable, and the receipt is logged for auditability.”

## 7. Projects + AI Editor + Export (Creator Workspace)
- **URL:** /projects
- **Shot:** Projects list with a new project flow, then AI Studio generation, timeline edit, and export UI.
- **Steps:**
  1. **Current page:** `/settings`, confirm settings heading is visible.
  2. **Navigate:** **Current page:** `/settings`, click "Projects" in the sidebar/nav → lands on `/projects`, confirm project list heading appears.
  3. **Action:** **Current page:** `/projects`, click "New project", confirm the create dialog appears.
  4. **Enter values:**
     - Project name = `[PROJECT_NAME="Creator draft"]`
  5. **Action:** **Current page:** `/projects`, click "Create", confirm the new project row appears.
  6. **Action:** **Current page:** `/projects`, click "Open" on "Creator draft", confirm navigation to `/projects/[id]`.
  7. **Action:** **Current page:** `/projects/[id]`, in the Library panel under "AI Studio", click "Generate", confirm redirect to `/settings` with the OpenAI key card visible.
  8. **Enter values:** **Current page:** `/settings`
     - OpenAI API key = `[OPENAI_API_KEY="sk-your-key"]`
  9. **Action:** **Current page:** `/settings`, click "Save key", confirm success toast and return to `/projects/[id]`.
  10. **Action:** **Current page:** `/projects/[id]`, open "AI Studio" → click "Generate" to open "Generate with Sora".
  11. **Enter values:**
      - Prompt = `[SORA_PROMPT="A creator filming a short clip on a city rooftop at sunrise, cinematic, smooth handheld motion"]`
  12. **Action:** **Current page:** `/projects/[id]`, click "Generate clip", confirm the job appears in "History" and the clip shows in the Library when ready.
  13. **Action:** **Current page:** `/projects/[id]`, drag the generated clip onto the timeline, confirm the clip block appears.
  14. **Action:** **Current page:** `/projects/[id]`, click "Text" in the left sidebar, set "Default text" to `[TITLE_TEXT="Sora vault teaser"]`, click "Title", confirm the title appears on the canvas.
  15. **Action:** **Current page:** `/projects/[id]`, click "Preview", confirm playback starts and playhead moves.
  16. **Action:** **Current page:** `/projects/[id]`, click "Export" then "Start Export", wait for "Export complete" state.
  17. **Verify on-screen:** **Current page:** `/projects/[id]`, confirm "Export complete" and "Download MP4" are visible.
- **Voiceover:**
  > "This is the creator workspace. We create a new draft called Creator draft and open the editor. AI Studio sends us to Settings to add the OpenAI key, then we generate a Sora clip, drop it on the timeline, add a title, preview, and export a finished MP4."

## 8. Upload (Publish AI Edit to Feed)
- **URL:** /upload
- **Shot:** Upload page with file picker, caption input, and Publish button; success redirect to feed.
- **Steps:**
  1. **Current page:** `/projects/[id]`, confirm “Export complete” is visible.
  2. **Navigate:** **Current page:** `/projects/[id]`, click “Upload” in top nav → lands on `/upload`, confirm “Upload” heading is visible.
  3. **Action:** **Current page:** `/upload`, click “Choose File”, confirm OS file picker opens.
  4. **Enter values:**
     - Video file = `[FILE="loomclip_ai_edit.mp4"]`
     - Caption = `[CAPTION="Sora rooftop teaser edited in LoomClip"]`
  5. Click “Publish”, wait for “Uploaded” toast and redirect to `/`.
  6. **Verify on-screen:** **Current page:** `/`, confirm the new clip appears in the feed with the caption visible.
- **Voiceover:**
  > “We upload the AI edit we just exported and publish it to the feed. After publishing, the new post is live in the feed.”
