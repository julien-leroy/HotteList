import { describe, expect, it } from "vitest";
import { archiveDate, eventLabel, isArchiveDue, isChristmas, nextChristmas } from "@/lib/event-cycle";
import { parisDay } from "@/lib/utils";

const noel = new Date("2026-12-25T12:00:00Z");

describe("archivage automatique", () => {
  it("attend sept jours pleins, à l'heure de Paris", () => {
    expect(isArchiveDue(noel, new Date("2026-12-24T12:00:00Z"))).toBe(false);
    expect(isArchiveDue(noel, new Date("2026-12-31T22:59:00Z"))).toBe(false); // 23 h 59 à Paris
    expect(isArchiveDue(noel, new Date("2026-12-31T23:01:00Z"))).toBe(true); // 1er janvier, 0 h 01
    expect(parisDay(archiveDate(noel))).toBe("2027-01-01");
  });
});

describe("Noël reconduit", () => {
  it("reconnaît Noël par son titre ou par sa date", () => {
    const june = new Date("2027-06-12T12:00:00Z");
    expect(isChristmas("Noël", noel)).toBe(true);
    expect(isChristmas("noel entre amis", june)).toBe(true);
    expect(isChristmas("Noe\u0308l", june)).toBe(true);
    expect(isChristmas("Fête de famille", noel)).toBe(true);
    expect(isChristmas("Anniversaire de Noélie", june)).toBe(false);
    expect(isChristmas("Anniversaire de Papa", june)).toBe(false);
  });
  it("garde le jour et passe à l'année suivante, ou à la prochaine à venir", () => {
    const now = new Date("2027-01-01T08:00:00Z");
    expect(parisDay(nextChristmas(noel, now))).toBe("2027-12-25");
    expect(parisDay(nextChristmas(new Date("2026-12-19T12:00:00Z"), now))).toBe("2027-12-19");
    expect(parisDay(nextChristmas(noel, new Date("2029-02-01T08:00:00Z")))).toBe("2029-12-25");
  });
  it("ne répète pas l'année dans le titre", () => {
    expect(eventLabel("Noël", 2026)).toBe("Noël 2026");
    expect(eventLabel("Noël 2026", 2026)).toBe("Noël 2026");
  });
});
