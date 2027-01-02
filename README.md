# 🌹 My Diary

A diary for the web and iPhone that only you can read. Every page and photo is locked on your device before it is sent, and your own
[Supabase](https://supabase.com) project stores only the locked form.

- **Home:** what you wrote today, and on this day in other years (or on the days around it), a button that opens today's page to write, or starts it, as many of your latest pages as fit, a button for a random page, and a garden with a flower for each year: the stem is longer when you wrote more pages
- **Diary:** like a notebook: decades that fold, the years and months in them, the pages of a month, and the page you read. The page fills the screen beside the lists, and two buttons on it make the lists narrow or wide. The button beside them shows the month in the calendar. The day, the place, the events of that day and the buttons stay at the top while you scroll. On a phone everything scrolls. A month or a year opens at the page you read there last on this device, or at its first page
- **Back:** the **<** beside the date of a page brings you back to where you opened it (Home, Calendar, Map or Search), just as you left it
- **Calendar:** a month at a glance. Each day you wrote is a small card: the weather and the mood below the number, a pale photo or the first words, and the place in the corner. Events such as birthdays stand at the top of their day, on a phone as dots. Press a day to read it with the events and to-dos of the day before, that day and the day after beside it, and an empty day to write for it. Two buttons at the top choose between the calendar of the diary and the one of your to-dos. The week starts on Monday
- **To-do:** the same list as in the to-do app, a project of its own (its time blocks and timer are only there): a note for each of the seven days of the week, with the **goals** of the week above them, **events** like a birthday or the dentist, **Inbox** for things without a day, **Stats**, and **Challenges**, like 31 days of yoga with the video of each day. On a phone it shows one day. Its README tells what a to-do can do. To-dos are **not locked** (below)
- **Map:** a flower on each place you wrote from, larger when it has more pages. Press one to see its pages. A place is what you write in **Location**. **Find places on the map** looks the names up in a list of cities, and for a small town you press the spot yourself. The list has the places on the map first, the ones you wrote from most at the top, and the ones without a spot below. It shows the addresses of each place, and it also corrects a name on all of its pages at once, such as ĐL to Đà Lạt. No map service is used: the map and the cities are files of the app, and your places are locked like your pages
- **Location:** a new page starts with the place you wrote from last. The field opens a list of your places, and you can type a new one. **Use my location** finds the place you are at. The first time at a spot you choose the name of the place, and after you save, the diary knows the spot with its address. A place can have several, such as a hotel and a café in San Diego, and its flower stays where it is on the map. Once you allowed it, a page for today looks by itself. Your position is compared with your places on the device. When you press the button and the address is not known, [OpenStreetMap](https://www.openstreetmap.org/copyright) is asked for it, and you can correct what it finds. The spot is locked like your pages; **Take it off the map** in Map forgets the spots of a place
- **Address:** each page has its own address. A new page starts with the address of the last page before it when that is at the same place, or else with the one you used most there. The field opens a list of the addresses you used at the place, and you can type a new one. An address that you typed or chose stays when you change the location. On a page you see it when you point at the place, or tap it on a phone. Press the place, or tap it again, to open it in **Map**. **Map** has all addresses of a place, where you can change or remove one on all of its pages at once. Older pages without an address show the one their place had, and you can remove it from only those. Addresses are locked like your pages and only leave your device when you press **Open in Google Maps** in **Map**
- **Search:** without accents "mua" finds mưa, mùa and mua. With accents "mưa" finds only mưa
- **Photos:** press one to see it large. Drag its corner to change its size on the page
- **Write:** location, address, weather, mood, photos, and favorites. The events and to-dos around that day are beside the text, or below it on a phone. What you type is kept on the device at once, also without internet, until you press Save. While you type on a phone, only the text, the style buttons and Save are on the screen; press ✓ above the keyboard to see the rest again
- **Styles:** buttons above the page for **bold**, *italic*, underline, strikethrough, highlight, text color, hidden words, code, and a horizontal line: the vine of the Roses theme, or a string with snacks in the animal themes. Select words and press one, and press it again to take the style away. Without a selection it is the word at the cursor, or what you type next. The round button beside highlight and text color opens a color picker for any color; each device keeps your last ones. You see the styles while you write. Copied text keeps them when you paste it here again, and text from elsewhere comes in without its look
- **Times:** a time at the start of a line, such as `12:39am:` or `9h tối`, is shown on a small sky: night, sunrise, day or sunset. You type it as always, and the saved text stays the same. It needs am, pm, or sáng, trưa, chiều, tối, đêm or khuya: `9:30` alone stays as it is, because it can be morning or evening
- **Hidden words:** a moving cloud covers them on the page until you press it, and covers them again when you press once more. Lists, previews and the calendar show ••• in their place. Search finds the page, but does not show the words. You can read them in **Write**, on pale dots, and in a backup, and they have no lock of their own: whoever has the diary open can press them
- **Words and Fix dictation:** (on a phone the list opens from **My words** in Write) a list of names and words that dictation gets wrong, and a button that corrects the text with it. You see each change before you use it
- **Letters to yourself:** a page can have a day that is still to come. It stays out of "Latest pages" until then
- **New Year:** a category of its own for the page you write once a year, one envelope for each year. It opens only with a secret word, and its pages are never in the calendar, the search or the other lists. You find it below the years in **Diary**. Old ones get there with the import, while New Year is open
- **Themes:** Roses, Capy (two capybaras and a black cat), Roony the raccoon or Red the red panda, each with day and evening colors, also for New Year. Choose one in **Settings**; each device keeps its own choice
- **Fonts:** eight fonts for the titles, the buttons and what you write, from EB Garamond to handwriting. All of them have the Vietnamese letters. Choose one in **Settings**; each device keeps its own choice
- **Title:** change "My Diary" to your own title in **Settings**. It is kept only on that device. A phone always says "Diary"
- **Import from OneNote**, and a backup file

## How the lock works

- The first device makes a random **diary key**, which locks everything (AES-GCM, 256 bits), and a **diary code** of 28 letters and digits, which opens that key.
- The code is shown once. It is never sent or saved. Supabase has the key only in a form that the code opens.
- A new device needs three things: the address of the database, your sign-in, and the diary code. Then you choose a **passcode** for that device.
- The device keeps the key only locked with the passcode. It asks for the passcode each time you open or refresh the page, and after 15 minutes without a touch. Text you did not save yet stays on the device, locked.
- The passcode is never sent or saved. To change it, choose **Settings → New passcode**. If you forget it, choose **I forgot the passcode**. Both ask for your diary code. Each device has its own, and it should not be your New Year word.
- The title of the diary is not locked on the device, because the passcode page shows it. It is never sent.
- **If you lose the code and all your devices, nobody can open the diary.** Keep the code in two places.
- **New Year pages have a second lock**, with a key that your secret word opens. No device keeps that key: New Year closes when you press Close, when you reload the page, and after 5 minutes without a touch.
- If you forget the secret word, choose **I forgot the word** and type your diary code. So the diary code opens everything: don't keep it where somebody else can find it.

Someone who can see all of GitHub and Supabase still can't read a page. They can see how many pages and photos there are, their sizes, and when
they were saved. The lock does not protect against:

- your **to-dos** and **events**. They are normal text in Supabase and on your devices, so the to-do app can open without a code. Someone who gets into your Supabase account can read them. In the diary you see them only after the passcode
- someone who uses your device while the diary is open. They can read it, but not the New Year pages while New Year is closed. They do see that the category is there
- an expert who copies the files of your browser and tries every passcode. Six digits are only a million tries; a few words together are much harder
- someone who can **change** the code in your GitHub account: a changed app could read the diary the next time you open it. Turn on two-step sign-in there
- another website on the same address. All sites under `<you>.github.io` share one storage in the browser, so their code could reach the locked diary on your device, and read it while it is open. A free GitHub organization gives the diary its own address
- a lost device where the diary was open. It closes after 15 minutes, but from then on only the passcode protects it. Changing the diary code does not change that
- your position, when you press **Use my location** at a place whose address is not known. OpenStreetMap gets it, with the address of your website, but no words from the diary. Nothing is sent when the diary looks by itself
- the address of a YouTube playlist, when a challenge in the to-dos has one and its videos are not known yet. YouTube gets it from the app by itself, with the address of your website, but no words from the diary or the to-dos
- text you send with **Fix dictation**, which is read by the service that corrects it (below)

## Set it up

You need Node 26 or newer (`nvm use`). There is nothing to install.

### 1. Database

1. Use the Supabase project of your other apps, or a new one. Every name here starts with `diary` or `todo`.
2. **SQL Editor → New query**: paste all of [`supabase/schema.sql`](supabase/schema.sql) and run it. Do the same with [`supabase/todo.sql`](supabase/todo.sql) for the to-dos.
3. **Authentication → Sign In / Providers**: "Allow new users to sign up" must be **off**.
4. **Authentication → URL Configuration → Redirect URLs**: add `https://<you>.github.io/<repo>/`. The links in emails need it, such as **Forgot password?**. Signing in works without it.

### 2. Website

1. Push to GitHub, and set **Settings → Pages → Source** to **GitHub Actions**.
2. **Actions → Publish the website → Run workflow**. It is published only when you press this, not on every push.

### 3. First device, on a computer

1. Open the website. Fill in the Project URL and the publishable key of your database. They are in `supabase.config.json` on this computer, which is not in git, and in Supabase.
2. Sign in, save the diary code it shows, and choose a passcode.
3. **Settings → Import a folder**: choose the exported OneNote folder. You see what will be added before anything is saved. Importing again adds only what is missing.
4. Choose the days of the pages whose name and folder don't agree.

To use it without the website, run `npm start` and open http://localhost:4344.

### 4. iPhone

1. Open the site in Safari → **Share → Add to Home Screen**, and open it from there. The icon and Safari don't share what they keep, so set it up only in the icon. Before you remove the icon, press Save on what you are writing and have your diary code ready, because a new icon starts empty.
2. On the computer choose **Settings → Add a device**, send yourself the link, and paste it on the iPhone. Then sign in, type the diary code, and choose a passcode.

### 5. Fix dictation (optional)

It needs an API key from [platform.claude.com](https://platform.claude.com): **Settings → Dictation helper**. Set a monthly limit there.
The key is locked like your pages. When you press the button, the text (or the part you selected) and your list of words go straight from your device to
Anthropic, not through Supabase. By its [policy](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data) they are normally deleted within 30 days, with some exceptions.

### 6. Linux computer (optional)

`npm run app` puts **My Diary** in the app menu. It opens in a window of its own, and its files come from this computer and not from the website. It needs Google Chrome, but Chrome itself does not have to be open.

- It counts as a new device: sign in, type the diary code, and choose a passcode
- **A new version:** run `npm run app` again, then close the app and open it again. Do the same after you move this folder or install another Node
- **Remove it:** delete `~/.local/share/applications/my-diary.desktop` and the folder `~/.local/share/my-diary`. That folder has the sign-in and what was not sent yet

## Good to know

- **Save a backup** makes a zip with readable pages and photos. It needs internet, so that nothing is missing. It is not locked, so keep it in a safe place. New Year pages are in it only while New Year is open. Unpacked, it can be imported again.
- Supabase makes no backups on the free plan, and pauses a project after a week without activity; press **Restore** in its dashboard.
- Photos are made smaller (at most 2000 pixels) before they are saved. Keep the OneNote export if you want the originals.
- When two devices change the same page, the second one can keep both.
- Signing out removes the diary and the to-dos from the device.

## Marks in the text

The text is saved with these marks, and a backup shows them. You can type them too; they turn into the style when you save.

| You type | The page shows |
|---|---|
| `**words**` | bold (Ctrl+B) |
| `_words_` | italic (Ctrl+I). Some handwriting fonts have no slanted letters |
| `++words++` | underline (Ctrl+U) |
| `~~words~~` | strikethrough (Ctrl+Shift+X) |
| `==words==` or `=={#ffe08f}words==` | highlight, in the color of the theme or your own (Ctrl+Shift+H) |
| `%%{#c8102e}words%%` | text in your own color |
| <code>&#124;&#124;words&#124;&#124;</code> | hidden until you press it (Ctrl+Shift+P) |
| `` `words` `` | code (Ctrl+Shift+M). For more lines, put ```` ``` ```` on a line above and below them |
| `---` on a line of its own | the horizontal line |
| `- words` | a list |

## Commands

| Command | What it does |
|---|---|
| `npm start` | Build the site and open it at http://localhost:4344 |
| `npm run app` | Put the app in the app menu of this Linux computer, or update it there |
| `npm run dev` | The whole app with a local test database in Docker. Nothing reaches your real diary |
| `npm test` | Tests of the lock, the import and the database (needs Docker) |
| `npm run build` | Build the site into `dist/` |

## Layout

```
app/                  the website
  lock.js             the diary code, the passcode, and the locking of pages and photos
  data.js, store.js   your diary: opening, saving, and the locked copies on the device
  supa.js             talks to Supabase
  notes.js, move.js   import and backup; old-names.js reads the day from the name of an old page
  fix.js              Fix dictation
  pages.js, app.js    the screens, and what the buttons do
  style.css           the design of the screens; base.css has the Roses theme and what all screens share, themes.css the animal themes
  todo*               the to-dos. Copies from the to-do app: change them there
  parts.js, looks.js, dates.js, boxes.js, sign-in.js  small parts that the to-do app has copies of
  fonts.css           the fonts, and which one each choice in Settings uses
  text.js, marks.js   the marks for bold and the other styles: showing them, and changing them with the style buttons
  times.js            the time at the start of a line, and the sky for each hour
  editor.js           the text box of Write, which shows the styles while you type
  typing.js           the plain view above the keyboard while you type on a phone
  where.js            the Location and Address fields: their lists, and where you are now
  map.js, places.js   the map, and the names and addresses of places; world.js and cities.js are its outlines and cities
supabase/schema.sql   tables and privacy rules; safe to run again. todo.sql has the ones for the to-dos, a copy from the to-do app
scripts/build.js      builds dist/
scripts/desktop.js    puts the app in the app menu of a Linux computer, and opens it
scripts/make-map.js   makes world.js and cities.js again from newer data
scripts/make-animals.js  draws the pictures of the animal themes (app/capybara-*.svg, app/raccoon-*.svg, app/red-panda-*.svg, and their lines app/vine-*.svg)
  animal-parts.js     the capybaras, the raccoon and the red panda
  snacks.js           the snacks and small things that all animal themes share
  plants.js           the cactus and succulents that all animal themes share
  pencil.js           the shaky pencil line
scripts/make-signs.js  draws the signs for the weather and the mood (app/sign-*.svg), the sky of a time (app/sky-*.svg), and the ears or leaves that each theme puts on the moods (app/*-ears.svg)
scripts/make-marks.js  draws the vine of the Roses theme (app/vine-rose.svg) and the dots over hidden words (app/veil.svg)
scripts/make-icons.js  draws the app icon, capy's face (app/icon-*.png)
tests/                tests, and a local stand-in for Supabase
```

This project and the to-do app share files. After you change one of them, run `npm run share` in the `todo` folder and check in both projects. The README there has the list.

The outlines of the map are from [Natural Earth](https://www.naturalearthdata.com) (public domain). The cities are from [GeoNames](https://www.geonames.org) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
