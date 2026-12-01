/** What someone joining the newsroom tells us. No government ID is asked for. */
export type NewsroomDetails = {
  phone: string;
  addressLine: string;
  city: string;
  district: string;
  pincode: string;
  requestedRole: "reporter" | "editor";
  beat: string;
};

export const emptyDetails: NewsroomDetails = {
  phone: "",
  addressLine: "",
  city: "",
  district: "",
  pincode: "",
  requestedRole: "reporter",
  beat: "",
};

/** 10-digit Indian mobile, with or without +91 or spaces. */
export function cleanPhone(v: string) {
  let d = v.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  return d;
}

/** The first problem with the details, or null. Same rules as the database. */
export function checkDetails(d: NewsroomDetails): string | null {
  if (!/^[6-9]\d{9}$/.test(cleanPhone(d.phone))) return "Enter a 10-digit Indian mobile number.";
  if (d.addressLine.trim().length < 3) return "Enter your house or street.";
  if (d.city.trim().length < 2) return "Enter your city or town.";
  if (!d.district) return "Choose your district.";
  if (!/^[1-9]\d{5}$/.test(d.pincode.trim())) return "Enter a 6-digit PIN code.";
  if (d.beat.length > 120) return "Keep the area or beat under 120 characters.";
  return null;
}
