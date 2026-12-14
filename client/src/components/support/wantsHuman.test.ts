import { describe, it, expect } from "vitest";
import { wantsHuman } from "./wantsHuman";

describe("wantsHuman", () => {
  // The exact message that exposed the bug: it was answered with
  // "that request is outside what I cover", which is the worst possible
  // response to someone asking for help.
  it.each([
    "is there any way to contact support",
    "is there any way to coontact support",
    "how do I contact support?",
    "can I talk to a human",
    "I want to speak to a real person",
    "connect me with someone",
    "talk to an agent please",
    "contact the team",
    "customer service",
    "raise a ticket",
    "open a complaint",
    "submit a request",
    "is there a human I can ask",
    "escalate this",
    "speak to a manager",
    "human?",
    "you're not helping",
    "can someone from support contact me",
    "how can I get in touch?",
    "I want to report a bug",
    "any way to reach you?",
  ])("detects a request for a person: %s", (message) => {
    expect(wantsHuman(message)).toBe(true);
  });

  /*
   * The counter-examples matter as much as the matches. Opening a contact
   * form on an ordinary product question would be a worse failure than the
   * one this module fixes, and "support" appears constantly in questions
   * about file formats.
   */
  it.each([
    "does FileViewerHub support psd files?",
    "do you support .heic?",
    "can you support tiff",
    "what file formats do you support?",
    "which formats are supported?",
    "what are the supported file types",
    "is psd supported",
    "why won't my csv open?",
    "what is the maximum file size",
    "are my files uploaded anywhere",
    "how do I embed a viewer",
    "how do I save a file to my account",
    "email me the embed code",
    "write me a python script to parse csv",
    "what is the capital of France",
    "hi",
  ])("leaves an ordinary message alone: %s", (message) => {
    expect(wantsHuman(message)).toBe(false);
  });

  it("ignores messages too short to classify", () => {
    expect(wantsHuman("")).toBe(false);
    expect(wantsHuman("hi")).toBe(false);
    expect(wantsHuman("  ")).toBe(false);
  });

  it("is case insensitive", () => {
    expect(wantsHuman("TALK TO A HUMAN")).toBe(true);
    expect(wantsHuman("Contact Support")).toBe(true);
  });
});
