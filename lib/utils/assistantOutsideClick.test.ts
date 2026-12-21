import { describe, expect, it } from "vitest";
import { createOutsideClick } from "./assistantOutsideClick";

describe("createOutsideClick", () => {
  it("closes on a click outside", () => {
    const outside = createOutsideClick();
    outside.press();
    expect(outside.click(1)).toBe(true);
  });

  it("stays open on a click inside", () => {
    const outside = createOutsideClick();
    outside.press();
    outside.pressInside();
    expect(outside.click(1)).toBe(false);
  });

  it("closes once per press", () => {
    const outside = createOutsideClick();
    outside.press();
    outside.click(1);
    expect(outside.click(1)).toBe(false);
  });

  it("ignores a click without a press, like the one that opened the panel", () => {
    expect(createOutsideClick().click(1)).toBe(false);
  });

  it("ignores the keyboard and clicks made by code, also after scrolling the page", () => {
    const outside = createOutsideClick();
    outside.press();
    expect(outside.click(0)).toBe(false);
  });

  it("forgets a scroll outside once the chat is pressed", () => {
    const outside = createOutsideClick();
    outside.press();
    outside.press();
    outside.pressInside();
    expect(outside.click(1)).toBe(false);
  });
});
