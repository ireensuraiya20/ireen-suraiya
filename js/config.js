// Your settings. This is the only file you need to edit to personalise the site.
window.SITE = {
  name: "Ireen Suraiya",
  role: "Digital marketer",
  email: "ireensuraiya20@gmail.com",
  github: "", // add your GitHub link here later, e.g. "https://github.com/yourname"

  // Shown in the footer and the contact section. Add or remove lines freely.
  socials: [
    { label: "Facebook", handle: "Ireen Suraiya", href: "https://www.facebook.com/share/1Doaxg3wrz/" },
    { label: "Instagram", handle: "@ireen_suraiya20", href: "https://www.instagram.com/ireen_suraiya20" },
  ],

  // Header links. Add a line here when you add a page.
  nav: [
    { href: "index.html#services", label: "Services" },
    { href: "index.html#work", label: "Work" },
    { href: "blog.html", label: "Blog" },
    { href: "index.html#play", label: "Play" },
    { href: "advice.html", label: "Advice" },
    { href: "index.html#contact", label: "Contact" },
  ],

  // Paste these two values from Supabase (Project Settings > API) when you are ready.
  // The anon key is meant to be public. Your data is protected by the rules in supabase/schema.sql.
  // While these are empty the site runs in demo mode and saves everything in THIS browser only.
  supabase: {
    url: "https://vhqkfmydljqdficghdhc.supabase.co",
    anonKey: "sb_publishable_YUjfrTudBKSgzahspOFD-w_5qTLo9pL",
  },

  // Demo mode only: the password for admin.html. Ignored once Supabase is connected.
  localAdminPassword: "change-me",
};
