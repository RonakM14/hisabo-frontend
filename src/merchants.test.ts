import { describe, expect, it } from "vitest";
import {
  emptyMerchants,
  merchantStorageKey,
  resolveMerchant,
  setMerchantMatch,
} from "./merchants";
const tx = (description: string, id = "1") => ({
  id,
  description,
  type: "EXPENSE" as const,
});
describe("transaction merchant matching", () => {
  it("recognizes card descriptions without matching unrelated expense or income names", () => {
    const settings = emptyMerchants();
    expect(resolveMerchant(tx("SQ *STARBUCKS #123"), settings)?.name).toBe(
      "Starbucks",
    );
    expect(resolveMerchant(tx("UBER EATS 123"), settings)?.name).toBe(
      "Uber Eats",
    );
    expect(resolveMerchant(tx("Apple picking"), settings)).toBeUndefined();
    expect(
      resolveMerchant({ ...tx("Spotify"), type: "INCOME" }, settings),
    ).toBeUndefined();
  });
  it("remembers a custom match for the same description while respecting transaction exceptions", () => {
    const settings = {
      ...emptyMerchants(),
      custom: [
        {
          id: "custom-id",
          name: "Local Coffee",
          logo: "data:image/webp;base64,AA==",
        },
      ],
    };
    const first = tx("SQ *STARBUCKS #123");
    const other = tx("sq starbucks 123", "2");
    const remembered = setMerchantMatch(settings, first, "custom-id", true);
    expect(resolveMerchant(other, remembered)).toEqual(settings.custom[0]);
    const hidden = setMerchantMatch(remembered, other, "none", false);
    expect(resolveMerchant(other, hidden)).toBeUndefined();
    expect(resolveMerchant(first, hidden)?.name).toBe("Local Coffee");
    expect(
      resolveMerchant(
        other,
        setMerchantMatch(hidden, other, "automatic", false),
      )?.name,
    ).toBe("Starbucks");
    expect(merchantStorageKey("profile-a")).not.toBe(
      merchantStorageKey("profile-b"),
    );
  });
});
