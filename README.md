# Blue Hour portfolio (plain HTML, CSS and JavaScript)

No Node.js, no build step. Open the folder in any editor and edit the files.

| File | What it is |
| --- | --- |
| `index.html` | Home: hero, services, work, process, rabbit game, contact |
| `advice.html` | Public advice wall where visitors leave notes |
| `admin.html` | Your private inbox: read and reply to chats, manage advice |
| `css/styles.css` | All colours, fonts and layout |
| `js/config.js` | **Your name, email, Facebook, Instagram, GitHub link, menu, Supabase keys** |
| `js/bot.js` | The assistant that answers when you are away |
| `js/site.js` | Header, footer, star background, back-to-top and the **Ask me a question** chat (on every page) |
| `js/data.js` | Saves and loads data (Supabase, or demo mode) |
| `page-template.html` | Copy this to add a new page |
| `supabase/schema.sql` | Database tables and safety rules for Supabase |

## 1. Try it now (demo mode)

Double-click `index.html`. Everything works, but data is saved only in your own browser, so visitors on other devices cannot reach you yet.

To test the chat: open the site, click **Ask me a question** and send a message. The bot answers because you are "away". Then open `admin.html`, sign in with the password from `js/config.js` (`localAdminPassword`, default `change-me`) and reply. Leave the admin tab open and the chat shows "Online now" and the bot stays quiet.

## 2. Make it real with Supabase (free)

1. Create a project at supabase.com.
2. **SQL Editor > New query**: paste all of `supabase/schema.sql` and run it.
3. **Authentication > Users > Add user**: create your login (your email and a password).
4. In the SQL editor run: `insert into public.admins (email) values ('your-email');`
5. **Project Settings > API**: copy the **Project URL** and the **anon public** key into `js/config.js` under `supabase`.
6. Open `admin.html` and sign in with that email and password.

Never put the `service_role` key anywhere in this site. The anon key is meant to be public; the rules in `schema.sql` protect your data.

## 3. Put it online

**GitHub:** create a repository and upload all the files (drag and drop works on github.com, or use git).
**Vercel:** Add New > Project > import the repository. Leave Framework as "Other" and leave the build settings empty. Deploy.

## Add another page

Copy `page-template.html`, put your content in `<main>`, and add one line to `nav` in `js/config.js`. Keep the four script tags at the bottom: they add the header, footer, stars, back-to-top button and the Ask me chat automatically. Any button with `data-ask` opens the chat too.

## How the "away" bot works

While you are signed in on `admin.html` with the page open, the site knows you are online. About 45 seconds after you close it, visitors see "Away" and the assistant replies to their questions. Every message, from you or the bot, is saved in the same chat so you see the full conversation.

## Good to know

- The bot uses keyword rules in `js/bot.js`. Edit them to match your real prices and services.
- Chats refresh every few seconds, not instantly.
- Spam is limited by a hidden field and by limits inside the database (see `schema.sql`). It is fine for a personal site.
- The bot's reply is sent from the visitor's browser, so a determined visitor could post a fake "Assistant" line in their own chat. It cannot touch anyone else's chat or your admin account.
