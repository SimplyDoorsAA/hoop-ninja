/* Heat Games: keeps every game on the device so they all play with no internet.
   Built by tools/build_sw.py from tools/sw.heat.template.js. Don't edit sw.js by hand: the file list and the version come from the files themselves. */
const RELEASE = '1.72.0', HASH = '3d7564887d';
const FILES = {
 "apple-touch-icon.png": "47e363e4438e",
 "art/hoop-ninja.jpg": "11ca3efbc840",
 "art/lanternfall.jpg": "f4de624d4e46",
 "art/nrftw-guide.jpg": "be4a2ec052da",
 "art/wickdelve.jpg": "80cde1d58d6c",
 "fonts/lilita-one-latin-ext.woff2": "159522b82d65",
 "fonts/lilita-one-latin.woff2": "8d6cd0f29873",
 "hoop-ninja/apple-touch-icon.png": "ecd86d7abc58",
 "hoop-ninja/fonts/lilita-one-latin-ext.woff2": "159522b82d65",
 "hoop-ninja/fonts/lilita-one-latin.woff2": "8d6cd0f29873",
 "hoop-ninja/icon-192.png": "38c84494aedb",
 "hoop-ninja/icon-512.png": "2f7a0e424650",
 "hoop-ninja/index.html": "49757f2901cd",
 "hoop-ninja/manifest.webmanifest": "85f75f3cd822",
 "hoop-ninja/three.module.min.js": "08fd7545d13d",
 "icon-192.png": "3abccbfc181d",
 "icon-512.png": "6f1675f1f45c",
 "index.html": "42bfbda76626",
 "lanternfall/apple-touch-icon.png": "8d4a35454784",
 "lanternfall/icon-192.png": "7cf719fd6a21",
 "lanternfall/icon-512.png": "6718203b1c73",
 "lanternfall/index.html": "c4ea1b973f50",
 "lanternfall/lanternfall.js": "1b16aec45584",
 "lanternfall/manifest.webmanifest": "e22018fe7c02",
 "manifest.webmanifest": "717a382c1012",
 "move.js": "a08e001ee4f7",
 "nrftw-guide/apple-touch-icon.png": "506a0eab679e",
 "nrftw-guide/art/atlas.jpg": "f91b57ab877f",
 "nrftw-guide/art/boss-brood.jpg": "cb44941fec50",
 "nrftw-guide/art/boss-caretaker.jpg": "7b25158363bc",
 "nrftw-guide/art/boss-darak.jpg": "aca89945a446",
 "nrftw-guide/art/boss-echo.jpg": "b167b75c58fa",
 "nrftw-guide/art/boss-egg.jpg": "60101c98806f",
 "nrftw-guide/art/boss-huntress.jpg": "a004a1e79cd2",
 "nrftw-guide/art/boss-twins.jpg": "829b2ccfe1c8",
 "nrftw-guide/art/boss-warrick.jpg": "37afdbb49b61",
 "nrftw-guide/art/class-born.jpg": "6a44aa0e7b96",
 "nrftw-guide/art/class-guard.jpg": "dc60d784e92a",
 "nrftw-guide/art/class-hunters.jpg": "e67414837225",
 "nrftw-guide/art/class-scuttlers.jpg": "0beb33961952",
 "nrftw-guide/art/class-severed.jpg": "fdaad47c8cd4",
 "nrftw-guide/art/class-unspoken.jpg": "f108561d117e",
 "nrftw-guide/art/map/0-0.webp": "94ddc358dea5",
 "nrftw-guide/art/map/0-1.webp": "8e28ef1888f9",
 "nrftw-guide/art/map/0-2.webp": "e78ba82af3ea",
 "nrftw-guide/art/map/0-3.webp": "27f25526e828",
 "nrftw-guide/art/map/0-4.webp": "a490dc85d526",
 "nrftw-guide/art/map/0-5.webp": "ce9164cc5d0e",
 "nrftw-guide/art/map/0-6.webp": "1ff7d8eb9f26",
 "nrftw-guide/art/map/0-7.webp": "878931016dc8",
 "nrftw-guide/art/map/1-0.webp": "3edaa0a5a332",
 "nrftw-guide/art/map/1-1.webp": "4aceb687b1fb",
 "nrftw-guide/art/map/1-2.webp": "15bf914d0787",
 "nrftw-guide/art/map/1-3.webp": "008ca0ee9458",
 "nrftw-guide/art/map/1-4.webp": "d9874f005659",
 "nrftw-guide/art/map/1-5.webp": "ee040ce407bf",
 "nrftw-guide/art/map/1-6.webp": "c5bc19baec82",
 "nrftw-guide/art/map/1-7.webp": "c269364e3037",
 "nrftw-guide/art/map/2-0.webp": "114ed93615cf",
 "nrftw-guide/art/map/2-1.webp": "7b02d7de9aa7",
 "nrftw-guide/art/map/2-2.webp": "62574fb9786a",
 "nrftw-guide/art/map/2-3.webp": "853f0e1fddd9",
 "nrftw-guide/art/map/2-4.webp": "549167f3b56f",
 "nrftw-guide/art/map/2-5.webp": "c02c208ef815",
 "nrftw-guide/art/map/2-6.webp": "86ab6a2de996",
 "nrftw-guide/art/map/2-7.webp": "5dc5ed10dcf0",
 "nrftw-guide/art/map/3-0.webp": "81ade63ab58d",
 "nrftw-guide/art/map/3-1.webp": "51469ee516fb",
 "nrftw-guide/art/map/3-2.webp": "354dc37b86ed",
 "nrftw-guide/art/map/3-3.webp": "1b73fd567a89",
 "nrftw-guide/art/map/3-4.webp": "1e61a44bc402",
 "nrftw-guide/art/map/3-5.webp": "e9ea94a15e13",
 "nrftw-guide/art/map/3-6.webp": "896bbcf744f3",
 "nrftw-guide/art/map/3-7.webp": "92bd74afc2ac",
 "nrftw-guide/art/map/4-0.webp": "29eec0436460",
 "nrftw-guide/art/map/4-1.webp": "3762dc0f45fc",
 "nrftw-guide/art/map/4-2.webp": "f6a07f1109e7",
 "nrftw-guide/art/map/4-3.webp": "7571c161e98d",
 "nrftw-guide/art/map/4-4.webp": "a924c65eee39",
 "nrftw-guide/art/map/4-5.webp": "26f41876f9bd",
 "nrftw-guide/art/map/4-6.webp": "15027208867e",
 "nrftw-guide/art/map/4-7.webp": "db3abf00a60b",
 "nrftw-guide/art/map/5-0.webp": "5d8650ec4c2c",
 "nrftw-guide/art/map/5-1.webp": "bac0dbac9c71",
 "nrftw-guide/art/map/5-2.webp": "0998be20e2e2",
 "nrftw-guide/art/map/5-3.webp": "7756de8016a0",
 "nrftw-guide/art/map/5-4.webp": "18d6e134f0ef",
 "nrftw-guide/art/map/5-5.webp": "a4f5b343702e",
 "nrftw-guide/art/map/5-6.webp": "45978bbfe171",
 "nrftw-guide/art/map/5-7.webp": "41abd33b7096",
 "nrftw-guide/art/map/6-0.webp": "e38ec001505f",
 "nrftw-guide/art/map/6-1.webp": "caf0b4cd22fd",
 "nrftw-guide/art/map/6-2.webp": "2c72b2486784",
 "nrftw-guide/art/map/6-3.webp": "5546606d80bb",
 "nrftw-guide/art/map/6-4.webp": "0aa604b73680",
 "nrftw-guide/art/map/6-5.webp": "4f34057f9edb",
 "nrftw-guide/art/map/6-6.webp": "2b01feca800c",
 "nrftw-guide/art/map/6-7.webp": "02f06896091b",
 "nrftw-guide/art/map/7-0.webp": "9808cd929c3b",
 "nrftw-guide/art/map/7-1.webp": "52a46e680404",
 "nrftw-guide/art/map/7-2.webp": "723db1ce2b5b",
 "nrftw-guide/art/map/7-3.webp": "1f48e9314fe2",
 "nrftw-guide/art/map/7-4.webp": "c83c95f2b10a",
 "nrftw-guide/art/map/7-5.webp": "05f6d2404c54",
 "nrftw-guide/art/map/7-6.webp": "7a21179d7739",
 "nrftw-guide/art/map/7-7.webp": "6f26702c3af9",
 "nrftw-guide/art/place-crucible.jpg": "c74d44257b3f",
 "nrftw-guide/art/place-glades.jpg": "95656d3cccc2",
 "nrftw-guide/art/place-iona.jpg": "cefe7552d764",
 "nrftw-guide/art/place-keep.jpg": "de9dfe9c716e",
 "nrftw-guide/art/place-marin.jpg": "440a8b37bbb0",
 "nrftw-guide/art/place-meadows.jpg": "1710e754bd3c",
 "nrftw-guide/art/place-pass.jpg": "5195e9737d71",
 "nrftw-guide/art/place-sacrament.jpg": "eb950be8e500",
 "nrftw-guide/art/place-shallows.jpg": "49a0eb3baf4d",
 "nrftw-guide/art/place-trench.jpg": "9cdf06daf526",
 "nrftw-guide/art/view-camp.jpg": "657be0f284ec",
 "nrftw-guide/art/view-deep.jpg": "0a56d0e36fa5",
 "nrftw-guide/art/view-quarry.jpg": "1dd1bd7f7203",
 "nrftw-guide/art/view-rookery.jpg": "26c23b8d9bc1",
 "nrftw-guide/art/view-smithy.jpg": "a5529d3d5cc0",
 "nrftw-guide/art/view-temple.jpg": "7fc48ce15a68",
 "nrftw-guide/art/view-whisper.jpg": "d31be6e5b75b",
 "nrftw-guide/art/view-windmill.jpg": "941d47735fc3",
 "nrftw-guide/atlas.js": "a7d74038cd1d",
 "nrftw-guide/bench.css": "a4991ddbbe13",
 "nrftw-guide/bench.js": "f947727d4f78",
 "nrftw-guide/builds.js": "48709562ce34",
 "nrftw-guide/classes.js": "fb538b94e907",
 "nrftw-guide/climb.css": "6090146eef38",
 "nrftw-guide/climb.js": "88e71090c155",
 "nrftw-guide/coach.js": "c9e18fce326c",
 "nrftw-guide/data.js": "377e81a73bb7",
 "nrftw-guide/fonts/OFL-cormorant.txt": "60700d351cac",
 "nrftw-guide/fonts/OFL-karla.txt": "edf2c840acb9",
 "nrftw-guide/fonts/cormorant-latin-600-italic.woff2": "89530ea23b53",
 "nrftw-guide/fonts/cormorant-latin-700-normal.woff2": "046218af705a",
 "nrftw-guide/fonts/karla-latin-400-normal.woff2": "2e752e5cb86e",
 "nrftw-guide/fonts/karla-latin-700-normal.woff2": "0b2fb2abe907",
 "nrftw-guide/gear-data.js": "0e11a9090c4d",
 "nrftw-guide/gear.js": "9604934f8baf",
 "nrftw-guide/guide.css": "397e3dc4497f",
 "nrftw-guide/guide.js": "21519bc1788f",
 "nrftw-guide/help.js": "2c0f4aa922f7",
 "nrftw-guide/hundred.js": "c7509c65ea6e",
 "nrftw-guide/icon-192.png": "7a84dfb05b8b",
 "nrftw-guide/icon-512.png": "12950b4ec028",
 "nrftw-guide/index.html": "e37b98ac2ee9",
 "nrftw-guide/kit.css": "2ad2138a6236",
 "nrftw-guide/kit.js": "7b482868842d",
 "nrftw-guide/log.js": "99d9f33981c2",
 "nrftw-guide/manifest.webmanifest": "22f9d960f7ae",
 "nrftw-guide/map.css": "4ca810a0903b",
 "nrftw-guide/map.js": "e76529c37111",
 "nrftw-guide/marks.js": "98fb61925b66",
 "nrftw-guide/me-data.js": "745849350545",
 "nrftw-guide/me.css": "d3e0d07f4961",
 "nrftw-guide/me.js": "438e2740f549",
 "nrftw-guide/moon.css": "eb69cde94748",
 "nrftw-guide/more.css": "bd18dc274bd3",
 "nrftw-guide/more.js": "915ea98b6573",
 "nrftw-guide/pics.js": "6e1003f8e6d5",
 "nrftw-guide/play.js": "b041fe180856",
 "nrftw-guide/quick.js": "e0f8db250ef7",
 "nrftw-guide/routes.js": "e11de9574cbf",
 "nrftw-guide/sets.css": "11fead657245",
 "nrftw-guide/sets.js": "13c80a1a19f5",
 "nrftw-guide/setup.js": "ab510bfe9241",
 "nrftw-guide/share.js": "cc851a207cfe",
 "nrftw-guide/town.js": "03abac11c37e",
 "nrftw-guide/weave.js": "388040143368",
 "nrftw-guide/when.js": "7130bafc189e",
 "nrftw-guide/words.js": "aa794d79bc8b",
 "wickdelve/apple-touch-icon.png": "4358353ceb25",
 "wickdelve/armlook.js": "934c5b8b2fb6",
 "wickdelve/arms-skin.js": "ce0577f1846b",
 "wickdelve/arms.js": "8ba97b4b8f5d",
 "wickdelve/arms/CREDITS.txt": "c519f5e2e74f",
 "wickdelve/arms/sorrel-axe/colour.webp": "c7bafdecf8a4",
 "wickdelve/arms/sorrel-axe/normal.webp": "4791a7c4ea9b",
 "wickdelve/arms/sorrel-axe/rough.webp": "932bc0e6912b",
 "wickdelve/arms/sorrel-axe/shape.bin": "1656978224ff",
 "wickdelve/arms/sorrel-bow/colour.webp": "be5496f02f2c",
 "wickdelve/arms/sorrel-bow/normal.webp": "9e780388f5de",
 "wickdelve/arms/sorrel-bow/rough.webp": "1a3f7738d4ad",
 "wickdelve/arms/sorrel-bow/shape.bin": "b692f7313947",
 "wickdelve/arms/sorrel-rod/colour.webp": "8e3fcd7d5c3f",
 "wickdelve/arms/sorrel-rod/normal.webp": "b811c8ed5978",
 "wickdelve/arms/sorrel-rod/rough.webp": "e61e5a12e843",
 "wickdelve/arms/sorrel-rod/shape.bin": "f62cf3ba96c7",
 "wickdelve/arms/sorrel-sword/colour.webp": "0e61780023b2",
 "wickdelve/arms/sorrel-sword/normal.webp": "4522d6dd559a",
 "wickdelve/arms/sorrel-sword/rough.webp": "18d80404f00e",
 "wickdelve/arms/sorrel-sword/shape.bin": "7d56ca2dcee2",
 "wickdelve/arms/wren-axe/colour.webp": "18d453a8a112",
 "wickdelve/arms/wren-axe/normal.webp": "a7d8c00c96d0",
 "wickdelve/arms/wren-axe/rough.webp": "396495a2c429",
 "wickdelve/arms/wren-axe/shape.bin": "bebac406864b",
 "wickdelve/arms/wren-bow/colour.webp": "acceacef937a",
 "wickdelve/arms/wren-bow/normal.webp": "04bc20f1af9c",
 "wickdelve/arms/wren-bow/rough.webp": "0eca81a8b81e",
 "wickdelve/arms/wren-bow/shape.bin": "9177e514a349",
 "wickdelve/arms/wren-rod/colour.webp": "faba05b579d5",
 "wickdelve/arms/wren-rod/normal.webp": "7ca717f8b9d6",
 "wickdelve/arms/wren-rod/rough.webp": "fc36df0a664e",
 "wickdelve/arms/wren-rod/shape.bin": "71a1e2b996ca",
 "wickdelve/arms/wren-sword/colour.webp": "44f486217e10",
 "wickdelve/arms/wren-sword/normal.webp": "4cf7d0205859",
 "wickdelve/arms/wren-sword/rough.webp": "f152dd27e25f",
 "wickdelve/arms/wren-sword/shape.bin": "ef75e3293024",
 "wickdelve/art.js": "f55a5bd38bb7",
 "wickdelve/ashwing-skin.js": "eccf08871ff7",
 "wickdelve/ashwing.js": "53942d7ab92a",
 "wickdelve/ashwing/CREDITS.txt": "f9b6af607d00",
 "wickdelve/ashwing/body.bin": "d2ce013facb4",
 "wickdelve/ashwing/colour.webp": "be640d49f69f",
 "wickdelve/ashwing/normal.webp": "b240e273e7f1",
 "wickdelve/ashwing/rough.webp": "4a852c62a51b",
 "wickdelve/astroboss.js": "95c0ef66ec6c",
 "wickdelve/astronomer-skin.js": "fb8e951fcc18",
 "wickdelve/astronomer.js": "8ab71f97b9b2",
 "wickdelve/astronomer/CREDITS.txt": "dfc43a794179",
 "wickdelve/astronomer/body.bin": "6f6e0899e8c7",
 "wickdelve/astronomer/colour.webp": "9f4bc15257c6",
 "wickdelve/astronomer/normal.webp": "2fd6d909922c",
 "wickdelve/astronomer/rough.webp": "3b974e1bddcd",
 "wickdelve/bag.js": "95b9105df88d",
 "wickdelve/bagart.js": "84bdf3866f7a",
 "wickdelve/banter.js": "728eaf5e8dbc",
 "wickdelve/bellboss.js": "afd304c486e6",
 "wickdelve/bellows-skin.js": "0bcba5e4f54f",
 "wickdelve/bellows.js": "daffd33caff5",
 "wickdelve/bellows/CREDITS.txt": "d8d6ae00cfd8",
 "wickdelve/bellows/body.bin": "07b1baec6afa",
 "wickdelve/bellows/colour.webp": "80922da4b663",
 "wickdelve/bellows/normal.webp": "f79d73d8da61",
 "wickdelve/bellows/rough.webp": "5b530b20927d",
 "wickdelve/bellowsboss.js": "e8ef79b6c283",
 "wickdelve/bellwright-skin.js": "c1bd875dfaf2",
 "wickdelve/bellwright.js": "c764dbc82a2c",
 "wickdelve/bellwright/CREDITS.txt": "e064633b63e3",
 "wickdelve/bellwright/body.bin": "35795fe80461",
 "wickdelve/bellwright/colour.webp": "3a3f2332cda0",
 "wickdelve/bellwright/normal.webp": "fa577c23a74b",
 "wickdelve/bellwright/rough.webp": "f9ab0558de7c",
 "wickdelve/bits.js": "f6fb25942bf9",
 "wickdelve/blast-tick/CREDITS.txt": "ef7d80d16c3e",
 "wickdelve/blast-tick/body.bin": "7a73fa2621ff",
 "wickdelve/blast-tick/colour.webp": "d8f5a4ef19a7",
 "wickdelve/blast-tick/normal.webp": "bb7165ef1923",
 "wickdelve/blast-tick/rough.webp": "0e25727f5f7f",
 "wickdelve/blasttick-skin.js": "63db6b8b3e06",
 "wickdelve/blasttick.js": "cae71fc9b238",
 "wickdelve/bodies.js": "38d7d55a1ef3",
 "wickdelve/bog-stalker/CREDITS.txt": "b751fab25c52",
 "wickdelve/bog-stalker/body.bin": "0d95316bd0ef",
 "wickdelve/bog-stalker/colour.webp": "744aeb9e5ba5",
 "wickdelve/bog-stalker/normal.webp": "083cfc78fa05",
 "wickdelve/bog-stalker/rough.webp": "553ed9564fd1",
 "wickdelve/bonehide-skin.js": "c05b2ada4e50",
 "wickdelve/bonehide.js": "470bcf309839",
 "wickdelve/bonehide/CREDITS.txt": "6e3177d12fe7",
 "wickdelve/bonehide/body.bin": "acbd31a1ccec",
 "wickdelve/bonehide/colour.webp": "14005c8efda9",
 "wickdelve/bonehide/normal.webp": "c1686547b309",
 "wickdelve/bonehide/rough.webp": "eb4febbf1826",
 "wickdelve/bonfire.js": "924be3248018",
 "wickdelve/bosses.js": "0235beafb1df",
 "wickdelve/brannoch-skin.js": "3fe03116e146",
 "wickdelve/brannoch.js": "5e38bcd56e76",
 "wickdelve/brannoch/CREDITS.txt": "53fcd36ff5e9",
 "wickdelve/brannoch/body.bin": "601b78b60768",
 "wickdelve/brannoch/colour.webp": "5b083a8022f5",
 "wickdelve/brannoch/normal.webp": "f88c88967c4b",
 "wickdelve/brannoch/rough.webp": "de90fc298f00",
 "wickdelve/build.js": "ce7ce866af03",
 "wickdelve/burrower-skin.js": "a69cd6945a47",
 "wickdelve/burrower.js": "7c7ad0dda384",
 "wickdelve/burrower/CREDITS.txt": "5cf8b72963d7",
 "wickdelve/burrower/body.bin": "2f3de48b5097",
 "wickdelve/burrower/colour.webp": "e385078ba557",
 "wickdelve/burrower/normal.webp": "e6be3ed87123",
 "wickdelve/burrower/rough.webp": "2aaa29889558",
 "wickdelve/camera.js": "f43d51323f11",
 "wickdelve/camp.js": "ecc793f91cea",
 "wickdelve/campfolk.js": "746203ee8c76",
 "wickdelve/campset.js": "624149726657",
 "wickdelve/chests.js": "c44f5a87e4fa",
 "wickdelve/coarse.js": "3ef5eb5e4016",
 "wickdelve/coffin.js": "a91b405568a3",
 "wickdelve/country.js": "5a4b86ed0a4b",
 "wickdelve/deaths.js": "7e0eff28822e",
 "wickdelve/dimboss.js": "0e9c072c505c",
 "wickdelve/dimkeeper-skin.js": "aec9cf4ae38f",
 "wickdelve/dimkeeper.js": "5bc7f74283d8",
 "wickdelve/dimkeeper/CREDITS.txt": "2569a28cdaae",
 "wickdelve/dimkeeper/body.bin": "e5f9858510d5",
 "wickdelve/dimkeeper/colour.webp": "7b0759ecb1bc",
 "wickdelve/dimkeeper/normal.webp": "194ad368bece",
 "wickdelve/dimkeeper/rough.webp": "9c8f7b5cca05",
 "wickdelve/dirge-ghoul/CREDITS.txt": "f7c8139ef2c4",
 "wickdelve/dirge-ghoul/body.bin": "f94e22a4329c",
 "wickdelve/dirge-ghoul/colour.webp": "1fc508adacbf",
 "wickdelve/dirge-ghoul/normal.webp": "5094fa9c579d",
 "wickdelve/dirge-ghoul/rough.webp": "1e390cead6b7",
 "wickdelve/dirge-skin.js": "1f9c1d1adef3",
 "wickdelve/dirge.js": "8089a1a94e97",
 "wickdelve/dress.js": "b14db95d5526",
 "wickdelve/drift.js": "5b63c4f71b07",
 "wickdelve/drowned.js": "8830f8ea8d05",
 "wickdelve/eel-skin.js": "56c43bd90d94",
 "wickdelve/eel.js": "97a13532da8c",
 "wickdelve/eel/CREDITS.txt": "d368fec219d7",
 "wickdelve/eel/body.bin": "30a319ff7ecf",
 "wickdelve/eel/colour.webp": "671181ce93bd",
 "wickdelve/eel/normal.webp": "5da6cc9d3477",
 "wickdelve/eel/rough.webp": "b54d3650cc61",
 "wickdelve/eelboss.js": "e860aad513f3",
 "wickdelve/elements.js": "ebe1af5b47a7",
 "wickdelve/elites.js": "163098062915",
 "wickdelve/face.js": "14fe24909301",
 "wickdelve/farshade.js": "306f7db397b1",
 "wickdelve/feats.js": "ea43c3a9897c",
 "wickdelve/film.js": "54309eebb650",
 "wickdelve/finds.js": "4010c1f9e582",
 "wickdelve/flora.js": "1e5624d2bfdd",
 "wickdelve/folk.js": "0b9cf2b6c6e2",
 "wickdelve/forge.js": "894febb6c624",
 "wickdelve/fx.js": "52dc6dc1860e",
 "wickdelve/gamepad.js": "c82e8adad9a6",
 "wickdelve/gearkit.js": "fc031a19dcb1",
 "wickdelve/gearlook.js": "4e7289727e0c",
 "wickdelve/gearsorrel.js": "22ce87cdbe11",
 "wickdelve/gearwren.js": "6be8706be58f",
 "wickdelve/gemfight.js": "2cf374b3abcb",
 "wickdelve/gems.js": "ee6b3ffebc93",
 "wickdelve/ghoul-skin.js": "6a31463772bb",
 "wickdelve/ghoul.js": "8c9eb60dac72",
 "wickdelve/glossary.js": "1ea070d5b7ff",
 "wickdelve/gore.js": "c98e99a15cb5",
 "wickdelve/grave-moth/CREDITS.txt": "adca2c2297da",
 "wickdelve/grave-moth/body.bin": "a23cba85f5a2",
 "wickdelve/grave-moth/colour.webp": "9365dacf9ae8",
 "wickdelve/grave-moth/normal.webp": "516440fa1095",
 "wickdelve/grave-moth/rough.webp": "490d2e059c1e",
 "wickdelve/ground.js": "109331dcc1a7",
 "wickdelve/groundfx.js": "fda20a092507",
 "wickdelve/guardian.js": "7a17cd96da03",
 "wickdelve/heights.js": "de1c78a12a22",
 "wickdelve/herd.js": "373eea37e089",
 "wickdelve/hero.js": "6b7d3a1f8134",
 "wickdelve/hero3d.js": "d5c4dc251764",
 "wickdelve/heroes.js": "9d4c8a426ac7",
 "wickdelve/holdplans.js": "a4f206f3f2ff",
 "wickdelve/holds.js": "0fe329cce8b9",
 "wickdelve/hud.js": "77d7f7688183",
 "wickdelve/icon-192.png": "885107db2811",
 "wickdelve/icon-512.png": "94a6776d3aeb",
 "wickdelve/index.html": "8474753ede97",
 "wickdelve/items.js": "d847cb03b0cd",
 "wickdelve/kin.js": "cde22c903996",
 "wickdelve/land.js": "d7e7dd94d169",
 "wickdelve/landmarks.js": "acdd6b818952",
 "wickdelve/lastfall.js": "778fe71eb280",
 "wickdelve/light.js": "c65f27cf152e",
 "wickdelve/manifest.webmanifest": "e49792057d8a",
 "wickdelve/marks.js": "66db4d42224d",
 "wickdelve/mire-skin.js": "448ae3c5385b",
 "wickdelve/mire.js": "ea09b9cb673a",
 "wickdelve/monster.js": "afe26f037779",
 "wickdelve/monsters2.js": "8ceee0a8e5d0",
 "wickdelve/moth-skin.js": "bfb5ac5c6c48",
 "wickdelve/moth.js": "5b419fcee42a",
 "wickdelve/mother-mire/CREDITS.txt": "fc985cd7cbc7",
 "wickdelve/mother-mire/body.bin": "c75d18e27f74",
 "wickdelve/mother-mire/colour.webp": "0c4775f04ca0",
 "wickdelve/mother-mire/normal.webp": "90722295a964",
 "wickdelve/mother-mire/rough.webp": "03436591aca0",
 "wickdelve/moves.js": "70442b69b102",
 "wickdelve/music.js": "cb5b7c23c42a",
 "wickdelve/odda/CREDITS.txt": "b96f2bfd4dfa",
 "wickdelve/odda/body.bin": "ffc8dec9dac5",
 "wickdelve/odda/colour.webp": "ef0002ee51e0",
 "wickdelve/odda/normal.webp": "262ba7b276d9",
 "wickdelve/odda/rough.webp": "4ed04b08b1f2",
 "wickdelve/oddafig-skin.js": "e29851800dbf",
 "wickdelve/oddafig.js": "ed3ecd792767",
 "wickdelve/packs.js": "6c2c0c53b9f5",
 "wickdelve/pad.js": "172e97b19222",
 "wickdelve/phone.js": "756e2f492134",
 "wickdelve/photo.js": "92877d72dfff",
 "wickdelve/pilgrim-skin.js": "63426b2defe5",
 "wickdelve/pilgrim.js": "934d0dcbfa0a",
 "wickdelve/pilgrim/CREDITS.txt": "fb2803693ac9",
 "wickdelve/pilgrim/body.bin": "54d621406e73",
 "wickdelve/pilgrim/colour.webp": "62dcf34df515",
 "wickdelve/pilgrim/normal.webp": "bdaa070c41f7",
 "wickdelve/pilgrim/rough.webp": "6655525677c6",
 "wickdelve/pilgrimboss.js": "4900cedf9a90",
 "wickdelve/post.js": "21ded6d7d05a",
 "wickdelve/prologue.js": "717a7c3d4667",
 "wickdelve/propkit.js": "a2945a95ed45",
 "wickdelve/props.js": "9f1d01aebd04",
 "wickdelve/propshape.js": "19059277192a",
 "wickdelve/quests.js": "50eebe46b865",
 "wickdelve/quill-skin.js": "3e93cd99ed9f",
 "wickdelve/quill.js": "3ee1d5dba662",
 "wickdelve/quill/CREDITS.txt": "0668bd0d764c",
 "wickdelve/quill/body.bin": "634f249c49ea",
 "wickdelve/quill/colour.webp": "855f9fe76cea",
 "wickdelve/quill/normal.webp": "ac20499b9bc8",
 "wickdelve/quill/rough.webp": "131250906591",
 "wickdelve/ragdoll.js": "81641ff6d269",
 "wickdelve/relics.js": "4e284bf97ade",
 "wickdelve/relief.js": "9684b3c260b7",
 "wickdelve/roads.js": "d531fd6e98cf",
 "wickdelve/rot-ghoul/CREDITS.txt": "0777c6303f57",
 "wickdelve/rot-ghoul/body.bin": "36ef23075eb1",
 "wickdelve/rot-ghoul/colour.webp": "ba30108899ef",
 "wickdelve/rot-ghoul/normal.webp": "2179594b4cd2",
 "wickdelve/rot-ghoul/rough.webp": "c13f2b4eb7b5",
 "wickdelve/run.js": "b80ecf296431",
 "wickdelve/scuff.js": "a35da5a64ddf",
 "wickdelve/sculpt.js": "bb200ea88a01",
 "wickdelve/setfight.js": "839a710fe435",
 "wickdelve/shore.js": "5dc4a97a1315",
 "wickdelve/signs.js": "0f6e3a284627",
 "wickdelve/sitekit.js": "8174efb83f4f",
 "wickdelve/sites.js": "5f20a814d49d",
 "wickdelve/skies.js": "1b4ecf61f2c5",
 "wickdelve/skins.js": "53f24558729d",
 "wickdelve/slots.js": "94ed84df152c",
 "wickdelve/soft.js": "1dc36eda7f94",
 "wickdelve/soon.js": "0bff6d62152a",
 "wickdelve/sorrel-skin.js": "109eee3a52f0",
 "wickdelve/sorrel.js": "19272e7ab314",
 "wickdelve/sorrel3d/CREDITS.txt": "830e4c35bf6f",
 "wickdelve/sorrel3d/body.bin": "6b098a2916d7",
 "wickdelve/sorrel3d/colour.webp": "a0088e5f21eb",
 "wickdelve/sorrel3d/normal.webp": "0c707e76548b",
 "wickdelve/sorrel3d/rough.webp": "fffc3fd7c5ef",
 "wickdelve/souls.js": "456436eda7db",
 "wickdelve/sound.js": "27be4ee8381d",
 "wickdelve/soundshop.js": "0cb28cffb989",
 "wickdelve/sporemaw-skin.js": "adbafb6d585d",
 "wickdelve/sporemaw.js": "655b7d909e13",
 "wickdelve/sporemaw/CREDITS.txt": "8e01406bd581",
 "wickdelve/sporemaw/body.bin": "d47896832eb7",
 "wickdelve/sporemaw/colour.webp": "65ceef17a9c8",
 "wickdelve/sporemaw/normal.webp": "e99a3811c60d",
 "wickdelve/sporemaw/rough.webp": "ba497c7f6c69",
 "wickdelve/stalker-skin.js": "1bfe7bdfb062",
 "wickdelve/stalker.js": "e706df7fb992",
 "wickdelve/staydown.js": "d5f199e94eab",
 "wickdelve/stories.js": "e0f71091f1f7",
 "wickdelve/surfaces.js": "eedea21e8c80",
 "wickdelve/tails.js": "57fc26b48c4e",
 "wickdelve/tales.js": "ec51f8432eeb",
 "wickdelve/testmode.js": "e15e99be0c1b",
 "wickdelve/threadboss.js": "6758e884419f",
 "wickdelve/threadwright-skin.js": "1801cf5d5eef",
 "wickdelve/threadwright.js": "9d78495355c4",
 "wickdelve/threadwright/CREDITS.txt": "9c3789984f17",
 "wickdelve/threadwright/body.bin": "fdabd4d91898",
 "wickdelve/threadwright/colour.webp": "65b30fb931a0",
 "wickdelve/threadwright/normal.webp": "f2804e0852f5",
 "wickdelve/threadwright/rough.webp": "4bf1ede08499",
 "wickdelve/three.module.min.js": "08fd7545d13d",
 "wickdelve/tide-skin.js": "8ae0e04482ec",
 "wickdelve/tide.js": "46eb52c4a7a6",
 "wickdelve/tide/CREDITS.txt": "3d353b0caef7",
 "wickdelve/tide/body.bin": "2611dedb2d84",
 "wickdelve/tide/colour.webp": "a8cea33c26ba",
 "wickdelve/tide/normal.webp": "81d9175e2cc7",
 "wickdelve/tide/rough.webp": "aa44f75946f9",
 "wickdelve/tideboss.js": "ce3732291ccc",
 "wickdelve/twinwick-skin.js": "5953745ee338",
 "wickdelve/twinwick.js": "1e98e8d7926e",
 "wickdelve/twinwick/CREDITS.txt": "a034bae853fe",
 "wickdelve/twinwick/body.bin": "0c08c125a5b4",
 "wickdelve/twinwick/colour.webp": "c2762938039f",
 "wickdelve/twinwick/normal.webp": "9525af95aedd",
 "wickdelve/twinwick/rough.webp": "b51e91e1f5b3",
 "wickdelve/voices.js": "b326f13bb24f",
 "wickdelve/warden-skin.js": "948ae7715a4f",
 "wickdelve/warden.js": "44d21ae2693e",
 "wickdelve/warden/CREDITS.txt": "b7f7047ff44f",
 "wickdelve/warden/body.bin": "ceb2fe10c544",
 "wickdelve/warden/colour.webp": "e4bbeadfc551",
 "wickdelve/warden/normal.webp": "789134bbbb47",
 "wickdelve/warden/rough.webp": "559090146458",
 "wickdelve/wardenboss.js": "3b40f936c35e",
 "wickdelve/warm.js": "40a5a949db8b",
 "wickdelve/weather.js": "615b7190b5e1",
 "wickdelve/wilds.js": "d8192156e32d",
 "wickdelve/wren-skin.js": "07886eb0e108",
 "wickdelve/wren.js": "b8c50442cd26",
 "wickdelve/wren3d/CREDITS.txt": "33de6457d0fc",
 "wickdelve/wren3d/body.bin": "bd94e778c692",
 "wickdelve/wren3d/colour.webp": "75a4755fdd83",
 "wickdelve/wren3d/normal.webp": "7d88f05d4530",
 "wickdelve/wren3d/rough.webp": "c46a142cff55"
};
const EXTRAS = {"hoop-ninja/intro.mp4": "7c66c4dc0a45"}; // nice to have: if Hoop Ninja's 6 MB movie can't download, everything else is still saved
const SCOPE = new URL(self.registration.scope).pathname;
const PREFIX = 'heat-games' + SCOPE + '@', CACHE = PREFIX + HASH; // the folder is in the name, so a copy at another address is never touched
const MARK = '__files.json'; // each saved copy lists its files, so an update only downloads what changed
const at = p => new URL(p, self.registration.scope).href;
const LEGACY = 'hoop-ninja-offline-'; // the saved copy from before Heat Games, when Hoop Ninja was the whole site

// a file only counts if it came straight from this site (no Wi-Fi sign-in page) and is exactly the file this version was built with
async function get(p, hash) {
  const r = await fetch(new Request(at(p) + '?h=' + hash, { cache: 'reload' }));
  if (!r || !r.ok || r.redirected) throw new Error('bad download: ' + p);
  if (self.crypto && crypto.subtle) {
    const d = new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()));
    const got = Array.from(d.slice(0, 6), b => b.toString(16).padStart(2, '0')).join('');
    if (got !== hash) throw new Error('not this version yet: ' + p);
  }
  return r;
}
async function older() { // what earlier saved copies of this same site already hold
  const have = {};
  for (const k of await caches.keys()) {
    if (!k.startsWith(PREFIX) || k === CACHE) continue;
    const c = await caches.open(k), m = await c.match(at(MARK)); if (!m) continue;
    let list = {}; try { list = await m.json(); } catch (e) {}
    for (const p in list) have[p] = { hash: list[p], c };
  }
  return have;
}
async function fetchOrCopy(p, hash, have) {
  if (have[p] && have[p].hash === hash) { const r = await have[p].c.match(at(p)); if (r) return r; }
  return get(p, hash);
}
self.addEventListener('install', e => { // all or nothing: every file is ready before any is saved, so an update cut short changes nothing
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE && !(await (await caches.open(k)).match(at(MARK)))) await caches.delete(k); // left by a download that was cut short
    const have = await older(), again = !!(await (await caches.open(CACHE)).match(at(MARK)));
    const got = await Promise.all(Object.keys(FILES).map(async p => [p, await fetchOrCopy(p, FILES[p], have)]));
    try {
      const c = await caches.open(CACHE);
      await Promise.all(got.map(([p, r]) => c.put(at(p), r)));
      await c.put(at(MARK), new Response(JSON.stringify(Object.assign({}, FILES, EXTRAS)), { headers: { 'Content-Type': 'application/json' } }));
    } catch (err) { if (!again) await caches.delete(CACHE); throw err; } // no room: leave nothing half-saved, the version before keeps working
    try { // the movie last: if there's no room for it, the games are still saved
      const c = await caches.open(CACHE);
      for (const p in EXTRAS) if (have[p] && have[p].hash === EXTRAS[p]) { const r = await have[p].c.match(at(p)); if (r) await c.put(at(p), r); }
    } catch (err) {}
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
      else if (k.startsWith(LEGACY)) { // only clears files saved from this same address; a Hoop Ninja saved from another address keeps working
        const c = await caches.open(k); let left = 0;
        for (const r of await c.keys()) { if (new URL(r.url).pathname.startsWith(SCOPE)) await c.delete(r); else left++; }
        if (!left) await caches.delete(k);
      }
    }
    await self.clients.claim();
    extras(); // the movie downloads after the games are ready, without holding them up
  })());
});

const OFFLINE_PAGE = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>Heat Games</title><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#1c0f1d;color:#fff;font:20px system-ui,-apple-system,sans-serif;text-align:center;padding:24px;box-sizing:border-box">' +
  '<main><h1 style="font-size:28px">Heat Games isn\'t saved on this device yet</h1><p>Connect to Wi-Fi and open it again. After that the games play with no internet.</p></main></html>';

function fileFor(rel, navigate) { // the saved file an address means, or null
  if (navigate && (rel === '' || rel.endsWith('/'))) rel += 'index.html';
  if (rel in FILES || rel in EXTRAS) return rel;
  if (!navigate && 'hoop-ninja/' + rel in Object.assign({}, FILES, EXTRAS)) return 'hoop-ninja/' + rel; // a Hoop Ninja left open from before Heat Games still finds its files
  return null;
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;
  const rel = url.pathname.slice(SCOPE.length);
  if (rel.startsWith('api/') || rel.includes('/api/')) return; // test copies and a home server's save API aren't part of this
  if (req.mode === 'navigate') {
    if (rel + '/index.html' in FILES) { e.respondWith(Response.redirect(at(rel + '/') + url.search, 302)); return; } // "/lanternfall" -> "/lanternfall/"
    const p = fileFor(rel, true);
    e.respondWith(saved(p).then(r => r || fetch(req))
      .catch(() => new Response(OFFLINE_PAGE, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
    return;
  }
  const p = fileFor(rel, false);
  if (!p) return;
  if (req.headers.has('range')) e.respondWith(saved(p).then(hit => hit ? piece(req, hit) : fetch(req))); // iPad Safari asks for a movie in pieces
  else e.respondWith(saved(p).then(hit => hit || fetch(req)));
});
const saved = p => p ? caches.open(CACHE).then(c => c.match(at(p))).catch(() => undefined) : Promise.resolve(undefined);

async function piece(req, res) { // a 206 'partial content' answer for a Range request, cut from the saved file
  const blob = await res.blob(), size = blob.size, m = /^bytes=(\d*)-(\d*)$/.exec((req.headers.get('range') || '').trim());
  let start = 0, end = size - 1;
  if (m && m[1] !== '') { start = +m[1]; if (m[2] !== '') end = Math.min(+m[2], size - 1); }
  else if (m && m[2] !== '') start = Math.max(0, size - +m[2]);
  if (!m || start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return new Response(blob.slice(start, end + 1), { status: 206, statusText: 'Partial Content', headers: { 'Content-Type': res.headers.get('Content-Type') || 'video/mp4',
    'Content-Range': 'bytes ' + start + '-' + end + '/' + size, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}
let extrasP = null; // one movie download at a time
const extras = () => extrasP || (extrasP = caches.open(CACHE).then(c => Promise.all(Object.keys(EXTRAS).map(p => c.match(at(p))
  .then(hit => hit || get(p, EXTRAS[p]).then(r => c.put(at(p), r)).catch(() => {}))))).catch(() => {}).then(() => { extrasP = null; }));
async function status() {
  const c = await caches.open(CACHE), missing = [], extrasMissing = [], all = Object.keys(FILES);
  for (const p of all) if (!(await c.match(at(p)))) missing.push(p);
  for (const p in EXTRAS) if (!(await c.match(at(p)))) extrasMissing.push(p);
  return { version: RELEASE, total: all.length, have: all.length - missing.length, missing, extrasMissing };
}
async function heal() {
  const c = await caches.open(CACHE);
  for (const p of (await status()).missing) { try { await c.put(at(p), await get(p, FILES[p])); } catch (err) {} }
  await extras();
  return status();
}
self.addEventListener('message', e => { // a page asks: is everything saved? / download what's missing
  const port = e.ports && e.ports[0], type = e.data && e.data.type;
  if (!port || (type !== 'status' && type !== 'heal')) return;
  e.waitUntil((type === 'heal' ? heal() : status()).then(s => port.postMessage(s), err => port.postMessage({ error: String(err) })));
});
