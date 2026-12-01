"use client";

import { districts } from "@/lib/sj24/catalog";
import type { NewsroomDetails } from "@/lib/newsroom-details";

export function NewsroomDetailsFields({
  value,
  onChange,
}: {
  value: NewsroomDetails;
  onChange: (next: NewsroomDetails) => void;
}) {
  const set = <K extends keyof NewsroomDetails>(k: K, v: NewsroomDetails[K]) => onChange({ ...value, [k]: v });
  return (
    <>
      <div className="field">
        <label htmlFor="nd-phone">Mobile number</label>
        <div className="input-prefix">
          <span aria-hidden="true">+91</span>
          <input
            id="nd-phone"
            className="input"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="98640 12345"
            required
            value={value.phone}
            onChange={(e) => set("phone", e.target.value)}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="nd-address">House / street</label>
        <input
          id="nd-address"
          className="input"
          autoComplete="address-line1"
          required
          maxLength={200}
          value={value.addressLine}
          onChange={(e) => set("addressLine", e.target.value)}
        />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="nd-city">City / town</label>
          <input
            id="nd-city"
            className="input"
            autoComplete="address-level2"
            required
            maxLength={80}
            value={value.city}
            onChange={(e) => set("city", e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="nd-pin">PIN code</label>
          <input
            id="nd-pin"
            className="input"
            inputMode="numeric"
            autoComplete="postal-code"
            pattern="[1-9][0-9]{5}"
            maxLength={6}
            required
            value={value.pincode}
            onChange={(e) => set("pincode", e.target.value.replace(/\D/g, ""))}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="nd-district">District</label>
        <select
          id="nd-district"
          className="input"
          required
          value={value.district}
          onChange={(e) => set("district", e.target.value)}
        >
          <option value="">Choose your district</option>
          {districts.map((d) => (
            <option key={d.slug} value={d.slug}>
              {d.name.en}
            </option>
          ))}
        </select>
      </div>
      <fieldset className="field">
        <legend>Role you&apos;re applying for</legend>
        <div className="radio-row">
          {(["reporter", "editor"] as const).map((r) => (
            <label key={r} className="radio">
              <input
                type="radio"
                name="nd-role"
                value={r}
                checked={value.requestedRole === r}
                onChange={() => set("requestedRole", r)}
              />
              {r === "reporter" ? "Reporter" : "Editor"}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label htmlFor="nd-beat">
          Area or beat you cover <span className="optional">(optional)</span>
        </label>
        <input
          id="nd-beat"
          className="input"
          maxLength={120}
          placeholder="e.g. Majuli, sports, agriculture"
          value={value.beat}
          onChange={(e) => set("beat", e.target.value)}
        />
      </div>
    </>
  );
}
