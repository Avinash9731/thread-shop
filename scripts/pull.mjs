// Downloads the static files that are not in this repo yet from the old (live) site into public/.
// Runs automatically before every deploy (see "build" in wrangler.jsonc). Files that already exist are left alone,
// so once you have run `npm run pull` and committed public/, the old site is no longer needed.
import { mkdir, writeFile, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ORIGIN = process.env.LEGACY_ORIGIN || 'https://mono-clothing.vercel.app';
const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const FILES = {
  'about.html': '65b04641945a6358f3e0b702ccf6f4ce056b7cfc',
  'account.html': '703e63d8754efadef1e60a22298f3e0bed6ed4ae',
  'checkout.html': '1587c3b79ad60357ff6cab327d9f1d3cee5fc45b',
  'contact.html': 'e54116a381ad1f59eab33e4e27ddd41bdb690515',
  'index.html': 'ff158153aec03ed8959883ad3f9c9e82abf52005',
  'login.html': '436511336c31bf24bbe1a94885582f1750548b5a',
  'success.html': '7017713735aa6d25af0d90bcc5328d4f1fa8bdbf',
  'assets/style.css': '70090bc189704ec4bde2d5c44892773a84e3e6f4',
  'assets/base.css': '2d2e1517dadb9a0ea1cdb1ff56350af27ba36246',
  'assets/icon.png': '21b47b20f47c5c68bd4cfede348b8a469a40f196',
  'assets/taste.css': 'd43cbdc492bc5398bffa8abe2d41f46ccb334220',
  'admin/legacy.html': '867b240c4be47365aef432b69312a286837b8eb4',
  'admin/light.css': '956eb2a962ac70970fa250a0f6a918fce435cb58',
  'admin/settings.js': '391859ac0125df647326dea2fbdd716f1a3a216c',
  'admin/settings.css': 'f5053434e4fe77bee1f70eca6abb1bb7c44465f2',
  'assets/hero/0.bin': '3f2ee54cffdf54f32e9c22aed6f7a8ec7d1977da',
  'assets/hero/1.bin': 'f95077941aa82028612bccb23c06bbb1a537dd2f',
  'assets/hero/2.bin': 'fde90bf69dcbf4c920fc10188c270d80c213dece',
  'assets/hero/3.bin': 'cb1e2ecade9248af2e2ef97364bda7d6c57c2a15',
  'assets/hero/4.bin': 'd0decea0887cd5ad3efbf1283ca2f3251c247e55',
  'assets/hero/5.bin': '8b340f4537408ef83da7e0f77bbaf4003d1f3e26',
  'assets/hero/6.bin': '023848b1878dda75befa0d3633d029ccd9d8530c',
  'assets/hero/7.bin': '5144e2b0f585fabbecea55d52930d68edeeeec78',
  'assets/hero/8.bin': '78567c2edf6993656e2cf66748942390b50b14bc',
  'assets/hero/9.bin': 'ba84c0a82a139b5faed45a9580e65b0e0dc8da3c',
  'assets/hero/10.bin': '50d50519b009ce57e7218da4f2e19889971c4c45',
  'assets/hero/11.bin': 'fd47c7c74f4a8d5643788bc9dc3b094facbe3975',
  'assets/hero/12.bin': '03d266732100ecb1548461de34f5eebb958dac19',
  'assets/hero/13.bin': 'c34f30f92b83aa4eec6c61865108fafe9268b04e',
  'assets/hero/14.bin': '96d1f70e8fa98da51731ab01aeccec777197ad6d',
  'assets/hero/15.bin': '7bf2b6f92821a3b7b1029a825aa9407c01fb46ff',
  'assets/hero/16.bin': 'b889dce26d4363254f4debb85a517be24889c25b',
};

const exists = (p) => access(p).then(() => true, () => false);
let failed = 0;
for (const [file, sha] of Object.entries(FILES)) {
  const dest = join(PUBLIC, file);
  if (await exists(dest)) continue;
  try {
    const r = await fetch(`${ORIGIN}/${file}`);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const buf = Buffer.from(await r.arrayBuffer());
    const got = createHash('sha1').update(buf).digest('hex');
    if (got !== sha) console.warn(`warning: ${file} differs from the version this repo was built from (the old site may have changed)`);
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, buf);
    console.log('pulled', file);
  } catch (e) { failed++; console.error('could not pull', file, '-', e.message); }
}
if (failed) { console.error(failed + ' file(s) missing. Is the old site still online?'); process.exit(1); }
