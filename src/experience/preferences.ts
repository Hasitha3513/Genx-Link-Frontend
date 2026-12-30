import { create } from "zustand";
import { openDB } from "idb";
import { createContext, useContext } from "react";
type UI = {
  dialog: string;
  show: (v: string) => void;
  folded: boolean;
  fold: () => void;
};
export const useUI = create<UI>((set) => ({
  dialog: "",
  show: (dialog) => set({ dialog }),
  folded: false,
  fold: () => set((x) => ({ folded: !x.folded })),
}));
export const prefs = (key: string) =>
  openDB("genex-ui-" + key, 1, {
    upgrade(db) {
      db.createObjectStore("preferences");
    },
  });
export const Language = createContext("en");
const words: Record<string, string[]> = {
  Overview: ["දළ විශ්ලේෂණය", "கண்ணோட்டம்"],
  Modules: ["මොඩියුල", "தொகுதிகள்"],
  "Point of sale": ["විකුණුම් කවුළුව", "விற்பனை முனையம்"],
  "Retail store": ["සිල්ලර වෙළඳසැල", "சில்லறைக் கடை"],
  "Owner trade": ["තොග වෙළඳසැල", "மொத்த விற்பனை"],
  Companies: ["සමාගම්", "நிறுவனங்கள்"],
  "Access preview": ["ප්‍රවේශ පාලනය", "அணுகல்"],
  Connections: ["සම්බන්ධතා", "இணைப்புகள்"],
  "Owner portal": ["හිමිකරු", "உரிமையாளர்"],
  "Sign out": ["ඉවත් වන්න", "வெளியேறு"],
  "Sales & inventory": ["විකුණුම් සහ තොග", "விற்பனையும் இருப்பும்"],
  "Sales trend": ["විකුණුම් ප්‍රවණතාව", "விற்பனைப் போக்கு"],
  "Sales by channel": ["නාලිකාව අනුව විකුණුම්", "விற்பனை வழிகள்"],
  "Stock by location": ["ශාඛා අනුව තොග", "கிளை வாரியான இருப்பு"],
  "New sale": ["නව විකිණීම", "புதிய விற்பனை"],
  "Available units": ["පවතින ඒකක", "கையிருப்பு"],
  "Pending reviews": ["සමාලෝචන", "நிலுவை மதிப்பீடுகள்"],
  "Demo receipts": ["ලදුපත්", "ரசீதுகள்"],
  "Net sales": ["ශුද්ධ විකුණුම්", "நிகர விற்பனை"],
  "Example sales": ["ආදර්ශ විකුණුම්", "மாதிரி விற்பனை"],
  "All workspaces": ["සියලු මොඩියුල", "அனைத்து தொகுதிகள்"],
  Register: ["ලේඛනය", "பதிவேடு"],
  "Form A": ["පෝරමය A", "படிவம் A"],
  "Form B": ["පෝරමය B", "படிவம் B"],
  Review: ["සමාලෝචනය", "மதிப்பாய்வு"],
  Operations: ["මෙහෙයුම්", "செயல்பாடுகள்"],
  Reports: ["වාර්තා", "அறிக்கைகள்"],
  Settings: ["සැකසුම්", "அமைப்புகள்"],
  Access: ["ප්‍රවේශය", "அணுகல்"],
  Specification: ["විස්තර", "விவரம்"],
  Add: ["එකතු කරන්න", "சேர்"],
  Basket: ["බඩු මල්ල", "கூடை"],
  Search: ["සොයන්න", "தேடு"],
  Preferences: ["මනාප", "விருப்பங்கள்"],
  Notifications: ["දැනුම්දීම්", "அறிவிப்புகள்"],
};
export function useText() {
  const lang = useContext(Language);
  return (s: string) =>
    lang === "en" ? s : words[s]?.[lang === "si" ? 0 : 1] || s;
}
