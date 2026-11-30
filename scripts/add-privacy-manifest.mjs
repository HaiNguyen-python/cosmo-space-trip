// Adds the app's privacy manifest (resources/ios/PrivacyInfo.xcprivacy) to the iOS project that
// `npx cap add ios` generates, without Xcode: it copies the file into ios/App/App/ and registers
// it in App.xcodeproj (a file reference in the App group, and a build file in the App target's
// "Copy Bundle Resources" phase). Safe to run again: it only updates the copy the second time.
// Run from the project folder: node scripts/add-privacy-manifest.mjs (configure-ios.sh does this).
import { copyFileSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const SRC = 'resources/ios/PrivacyInfo.xcprivacy';
const DEST = 'ios/App/App/PrivacyInfo.xcprivacy';
const PBX = 'ios/App/App.xcodeproj/project.pbxproj';
const NAME = 'PrivacyInfo.xcprivacy';

function fail(msg) { console.error('add-privacy-manifest: ' + msg); process.exit(1); }
if (!existsSync(SRC)) fail(SRC + ' is missing.');
if (!existsSync(PBX)) fail(PBX + ' not found. Run `npx cap add ios` first.');

copyFileSync(SRC, DEST);
let pbx = readFileSync(PBX, 'utf8');
if (pbx.includes('path = ' + NAME + ';')) {
  console.log('Privacy manifest updated (already in the Xcode project).');
  process.exit(0);
}

// Stable 24-hex-digit IDs, in the same style Xcode uses, that won't clash with the template's.
const id = salt => createHash('sha1').update('cosmo-privacy-' + salt).digest('hex').slice(0, 24).toUpperCase();
const FILE = id('file'), BUILD = id('build');
if (pbx.includes(FILE) || pbx.includes(BUILD)) fail('generated ID already used in the project.');

// 1. The file reference and the build file, at the start of their sections.
function addToSection(section, line) {
  const marker = '/* Begin ' + section + ' section */\n';
  if (!pbx.includes(marker)) fail('no ' + section + ' section in the project.');
  pbx = pbx.replace(marker, marker + line + '\n');
}
addToSection('PBXFileReference', '\t\t' + FILE + ' /* ' + NAME + ' */ = {isa = PBXFileReference; lastKnownFileType = text.xml; path = ' + NAME + '; sourceTree = "<group>"; };');
addToSection('PBXBuildFile', '\t\t' + BUILD + ' /* ' + NAME + ' in Resources */ = {isa = PBXBuildFile; fileRef = ' + FILE + ' /* ' + NAME + ' */; };');

// 2. Into the App group: the group whose children list the app's Info.plist.
const infoRef = pbx.match(/([0-9A-F]{24}) \/\* Info\.plist \*\/ = \{isa = PBXFileReference;[^}]*path = Info\.plist;/);
if (!infoRef) fail('could not find the App\'s Info.plist file reference.');
const groupRe = new RegExp('(isa = PBXGroup;\\s*children = \\(\\n)((?:[^)]*\\n)*?\\s*' + infoRef[1] + ' /\\* Info\\.plist \\*/,\\n)');
if (!groupRe.test(pbx)) fail('could not find the App group.');
pbx = pbx.replace(groupRe, (m, head, rest) => head + rest + '\t\t\t\t' + FILE + ' /* ' + NAME + ' */,\n');

// 3. Into the App target's resources phase: the one that copies Assets.xcassets.
const phaseRe = /(isa = PBXResourcesBuildPhase;[^)]*?files = \(\n)((?:[^)]*\n)*?[^)]*Assets\.xcassets in Resources \*\/,\n)/;
if (!phaseRe.test(pbx)) fail('could not find the App target\'s resources phase.');
pbx = pbx.replace(phaseRe, (m, head, rest) => head + rest + '\t\t\t\t' + BUILD + ' /* ' + NAME + ' in Resources */,\n');

writeFileSync(PBX, pbx);
console.log('Privacy manifest added to the App target (' + DEST + ').');
