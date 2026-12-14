import { describe, it, expect } from "vitest";
import { parseSupportReply, stripMarkersForStreaming } from "./parseReply";
import { REPLY_MARKERS } from "./knowledge";

describe("parseSupportReply", () => {
  it("returns a plain answer untouched", () => {
    const result = parseSupportReply("Open it with the CSV viewer at /csv-viewer.");
    expect(result.reply).toBe("Open it with the CSV viewer at /csv-viewer.");
    expect(result.needHuman).toBe(false);
    expect(result.offTopic).toBe(false);
  });

  it("strips the needHuman marker and raises the flag", () => {
    const result = parseSupportReply(
      `A person needs to look at this.\n${REPLY_MARKERS.needHuman}`,
    );
    expect(result.reply).toBe("A person needs to look at this.");
    expect(result.needHuman).toBe(true);
    expect(result.reply).not.toContain("[[");
  });

  it("strips the offTopic marker and raises the flag", () => {
    const result = parseSupportReply(
      `That is outside what I cover.\n${REPLY_MARKERS.offTopic}`,
    );
    expect(result.offTopic).toBe(true);
    expect(result.needHuman).toBe(false);
    expect(result.reply).not.toContain("[[");
  });

  it("prefers needHuman when the model emits both markers", () => {
    const result = parseSupportReply(
      `Hmm.\n${REPLY_MARKERS.offTopic}\n${REPLY_MARKERS.needHuman}`,
    );
    expect(result.needHuman).toBe(true);
    expect(result.offTopic).toBe(false);
  });

  // The behaviour this whole module exists for.
  it.each([
    "I have forwarded this to our team.",
    "I've escalated this to support.",
    "We have notified our engineers about the problem.",
    "I will pass this on to a colleague.",
    "I've logged this with our developers.",
    "I have emailed the team for you.",
  ])("removes the false claim: %s", (claim) => {
    const result = parseSupportReply(`Your file is too large. ${claim}`);
    expect(result.reply).toContain("Your file is too large.");
    expect(result.reply).not.toMatch(/forwarded|escalated|notified|pass this on|logged this|emailed the team/i);
    expect(result.reply).toContain("I cannot reach anyone myself");
    // A caught claim implies a person is wanted, even with no marker.
    expect(result.needHuman).toBe(true);
  });

  it("removes a false promise that someone will reply", () => {
    const result = parseSupportReply(
      "That looks like a bug. Someone will get back to you shortly.",
    );
    expect(result.reply).not.toMatch(/will get back to you/i);
    expect(result.needHuman).toBe(true);
  });

  // The narrowness matters as much as the catching: these are all legitimate.
  it.each([
    "Our team keeps saved files for 90 days.",
    "Contact support if it happens again.",
    "The support page explains the limits.",
    "You can email yourself a copy from your own mail client.",
  ])("leaves legitimate wording alone: %s", (sentence) => {
    const result = parseSupportReply(sentence);
    expect(result.reply).toBe(sentence);
    expect(result.needHuman).toBe(false);
  });

  it("keeps the useful advice when sweeping a claim mid-reply", () => {
    const result = parseSupportReply(
      "Try a desktop browser. I have reported this to the team. The limit is 25MB.",
    );
    expect(result.reply).toContain("Try a desktop browser.");
    expect(result.reply).toContain("The limit is 25MB.");
    expect(result.reply).not.toContain("reported this to the team");
  });

  it("falls back to empty rather than throwing on junk", () => {
    expect(parseSupportReply("").reply).toBe("");
    expect(parseSupportReply("   \n  ").reply).toBe("");
  });
});

describe("stripMarkersForStreaming", () => {
  it("passes ordinary text straight through", () => {
    const { safe, held } = stripMarkersForStreaming("Open the CSV viewer.");
    expect(safe).toBe("Open the CSV viewer.");
    expect(held).toBe("");
  });

  it("removes a complete marker", () => {
    const { safe } = stripMarkersForStreaming(`Done.${REPLY_MARKERS.needHuman}`);
    expect(safe).toBe("Done.");
  });

  // The reason this function exists: a marker split across two stream deltas
  // must not flash on screen as "[[NEED_HUM".
  it.each([
    "[",
    "[[",
    "[[N",
    "[[NEED_",
    "[[NEED_HUMAN",
    "[[OFF_TOP",
  ])("holds back a partial marker tail: %s", (partial) => {
    const { safe, held } = stripMarkersForStreaming(`All set.${partial}`);
    expect(safe).toBe("All set.");
    expect(held).toBe(partial);
  });

  it("never holds back text that merely contains a bracket", () => {
    const { safe, held } = stripMarkersForStreaming("Use [this guide] to start.");
    expect(safe).toBe("Use [this guide] to start.");
    expect(held).toBe("");
  });

  it("reassembles correctly across successive deltas", () => {
    // Simulate the stream arriving in awkward pieces.
    const deltas = ["Saved. ", "Try again.", "[[NEED", "_HUMAN]]"];
    let buffer = "";
    let shown = "";
    for (const delta of deltas) {
      buffer += delta;
      const { safe } = stripMarkersForStreaming(buffer);
      shown = safe;
    }
    expect(shown).toBe("Saved. Try again.");
    expect(shown).not.toContain("[");
  });
});
