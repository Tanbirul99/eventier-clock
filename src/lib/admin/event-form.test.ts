import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  MAX_CAPACITY,
  centsToPriceInput,
  eventFormErrors,
  eventFormSchema,
  isAllowedImageUrl,
  parseEventDateTime,
  parsePriceToCents,
  readEventForm,
  toDateTimeInput,
} from "@/lib/admin/event-form";

function form(overrides: Record<string, string> = {}) {
  const data = new FormData();
  const values: Record<string, string> = {
    title: "Summer Jazz Night",
    description: "An evening of live jazz under the stars.",
    category: "MUSIC",
    venue: "Riverside Hall",
    city: "Lisbon",
    startsAt: "2027-01-15T19:30",
    price: "25.50",
    capacity: "120",
    imageUrl: "",
    ...overrides,
  };
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("parsePriceToCents", () => {
  it("converts prices to integer cents without float errors", () => {
    assert.equal(parsePriceToCents("25"), 2500);
    assert.equal(parsePriceToCents("25.5"), 2550);
    assert.equal(parsePriceToCents("25.50"), 2550);
    assert.equal(parsePriceToCents("0.29"), 29); // 0.29 * 100 = 28.999… in floats
    assert.equal(parsePriceToCents("$1,250.10"), 125010);
    assert.equal(parsePriceToCents(" 0 "), 0);
  });

  it("rejects invalid prices", () => {
    for (const bad of [
      "",
      "-5",
      "25.555",
      "abc",
      "1e3",
      "25.",
      ".5",
      "Infinity",
    ]) {
      assert.equal(parsePriceToCents(bad), null, bad);
    }
  });

  it("round-trips through the form value", () => {
    assert.equal(centsToPriceInput(2550), "25.50");
    assert.equal(parsePriceToCents(centsToPriceInput(129)), 129);
  });
});

describe("event date and time", () => {
  it("treats datetime-local values as venue wall-clock time (UTC)", () => {
    const date = parseEventDateTime("2027-01-15T19:30");
    assert.equal(date?.toISOString(), "2027-01-15T19:30:00.000Z");
    assert.equal(toDateTimeInput(date!), "2027-01-15T19:30");
  });

  it("rejects malformed values", () => {
    for (const bad of [
      "",
      "2027-01-15",
      "2027-13-40T25:99",
      "tomorrow",
      "2027-01-15T19:30Z",
    ]) {
      assert.equal(parseEventDateTime(bad), null, bad);
    }
  });
});

describe("isAllowedImageUrl", () => {
  it("accepts site paths and https URLs", () => {
    assert.equal(isAllowedImageUrl("/images/events/music.svg"), true);
    assert.equal(isAllowedImageUrl("https://images.example.com/a.jpg"), true);
  });

  it("rejects everything else", () => {
    for (const bad of [
      "http://example.com/a.jpg",
      "javascript:alert(1)",
      "data:image/png;base64,xx",
      "//evil.com/a.jpg",
      "/a b.jpg",
      "/a\\b.jpg",
      "images/a.jpg",
    ]) {
      assert.equal(isAllowedImageUrl(bad), false, bad);
    }
  });
});

describe("eventFormSchema", () => {
  it("parses a valid form into database values", () => {
    const result = eventFormSchema.safeParse(readEventForm(form()));
    assert.equal(result.success, true);
    if (!result.success) return;
    assert.deepEqual(result.data, {
      title: "Summer Jazz Night",
      description: "An evening of live jazz under the stars.",
      category: "MUSIC",
      venue: "Riverside Hall",
      city: "Lisbon",
      startsAt: new Date("2027-01-15T19:30:00Z"),
      priceCents: 2550,
      capacity: 120,
      imageUrl: "/images/events/music.svg",
      isFeatured: false,
    });
  });

  it("reads the featured checkbox and keeps a given image", () => {
    const data = form({ imageUrl: "https://img.example.com/x.jpg" });
    data.set("isFeatured", "on");
    const result = eventFormSchema.parse(readEventForm(data));
    assert.equal(result.isFeatured, true);
    assert.equal(result.imageUrl, "https://img.example.com/x.jpg");
  });

  it("ignores fields that are not part of the form", () => {
    const data = form();
    data.set("slug", "hijack");
    data.set("status", "PUBLISHED");
    data.set("ticketsSold", "0");
    const result = eventFormSchema.parse(readEventForm(data));
    assert.equal("slug" in result, false);
    assert.equal("status" in result, false);
    assert.equal("ticketsSold" in result, false);
  });

  it("reports an error per invalid field", () => {
    const result = eventFormSchema.safeParse(
      readEventForm(
        form({
          title: "ab",
          description: "short",
          category: "PARTY",
          venue: "",
          startsAt: "soon",
          price: "-1",
          capacity: "0",
          imageUrl: "javascript:alert(1)",
        }),
      ),
    );
    assert.equal(result.success, false);
    if (result.success) return;
    const errors = eventFormErrors(result.error);
    assert.deepEqual(Object.keys(errors).sort(), [
      "capacity",
      "category",
      "description",
      "imageUrl",
      "priceCents",
      "startsAt",
      "title",
      "venue",
    ]);
  });

  it("validates capacity bounds and whole numbers", () => {
    for (const bad of ["0", "-3", "2.5", "abc", String(MAX_CAPACITY + 1)]) {
      const result = eventFormSchema.safeParse(
        readEventForm(form({ capacity: bad })),
      );
      assert.equal(result.success, false, bad);
    }
    const ok = eventFormSchema.safeParse(
      readEventForm(form({ capacity: String(MAX_CAPACITY) })),
    );
    assert.equal(ok.success, true);
  });

  it("trims text fields", () => {
    const result = eventFormSchema.parse(
      readEventForm(form({ title: "  Jazz Night  " })),
    );
    assert.equal(result.title, "Jazz Night");
  });
});
