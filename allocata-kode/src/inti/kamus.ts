import type { Arah } from './tipe';

/**
 * Kamus kata ke kategori bawaan. Isinya kata atau frasa huruf kecil tanpa tanda baca, dipisah koma.
 * Satu kata hanya boleh ada di satu kategori untuk arah yang sama, dan `uji/kamus.test.ts` memeriksanya.
 */
const daftar = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);

export const KAMUS: Record<Arah, Record<string, string[]>> = {
  keluar: {
    makan: daftar(`
      makan, makanan, mangan, maem, sarapan, breakfast, brunch, lunch, dinner, bukber, buka puasa, sahur, bekal, catering, katering, prasmanan, rantangan
      nasi, nasgor, nasduk, sego, uduk, liwet, magelangan, kebuli, biryani, briyani, mandhi, bento, lontong, ketupat, kupat
      warteg, warung, warung makan, warung nasi, rumah makan, restoran, resto, kantin, angkringan, burjo, warmindo, food court, foodcourt, ayce, all you can eat
      ayam, geprek, penyetan, penyet, lalapan, bebek, iga, daging, sapi, kambing, ikan, udang, cumi, kepiting, kerang, gurame, gurami, nila, bandeng, tongkol, tuna, salmon, patin, mujair, lele, pecel, teri, dendeng, rendang, sate, seafood
      soto, rawon, sop, sup, gulai, gule, kari, opor, tongseng, tengkleng, gudeg, rames, padang, krengsengan, krawu, semur, rica rica, betutu, pepes, pempek, empek empek, tekwan, coto, konro, bubur
      lauk, sayur, sambal, tahu, tempe, tahu tek, tahu campur, tahu gimbal, gado, ketoprak, karedok, pecak, rujak cingur, seblak, capcay, cap cay, fuyunghai
      mie, mi, bakmi, bakmie, bakso, baso, pangsit, yamin, kwetiau, kwetiaw, bihun, soun, ifumie, ramen, udon, soba, spaghetti, spageti, pasta, lasagna, carbonara
      burger, pizza, steak, steik, kebab, shawarma, sandwich, hotdog, hot dog, salad, sushi, sashimi, onigiri, gyoza, katsu, teriyaki, yakiniku, shabu, sukiyaki, suki, bibimbap, kimbap, bulgogi, tteokbokki, topokki, ramyun, dimsum, dim sum, hotpot, bbq, barbeque, grill
      kfc, mcd, mcdonald, mcdonalds, mekdi, burger king, pizza hut, phd, dominos, richeese, hokben, hoka hoka bento, yoshinoya, marugame, solaria, gacoan, wizzmie, kober, wingstop, texas chicken, hisana, sabana, cfc, rocket chicken, olive chicken, dcost, hanamasa
      gofood, go food, grabfood, grab food, shopeefood, shopee food
      beras, telur, telor, indomie, supermi, sarimi, sedaap, popmie, bumbu, bawang, cabai, cabe, tomat, kentang, wortel, bayam, kangkung, brokoli, sawi, terong, timun, jagung, kecap, saus, saos, garam, gula, santan, tepung, terigu, mentega, margarin, minyak, minyak goreng, kornet, sarden, sosis, nugget, abon, sereal, oatmeal, energen
      buah, pisang, apel, jeruk, mangga, semangka, melon, pepaya, anggur, alpukat, nanas, durian, salak, rambutan, kelengkeng, stroberi, pir
    `),
    jajan: daftar(`
      kopi, ngopi, coffee, americano, amerikano, latte, cappuccino, cappucino, capuccino, capucino, kapucino, espresso, espreso, macchiato, machiato, mocha, mochaccino, moccacino, affogato, frappe, frappuccino, cold brew, v60, dalgona, kopsus, kopken
      janji jiwa, jiwa toast, fore, tomoro, excelso, luckin, starbucks, starbuck, sbux, cafe, kafe, warkop, giras, nongkrong, nongki, cangkruk, cangkrukan, ngafe, hangout
      teh, tea, esteh, matcha, boba, milkshake, milk shake, smoothie, smoothies, jus, juice, soda, sirup, wedang, bandrek, bajigur, sekoteng, ronde, dawet, cendol, cincau, kolak, angsle, stmj
      es, minum, minuman, ngombe, aqua, le minerale, lemineral, cleo, air mineral, air minum, air putih
      susu, yakult, cimory, ultra milk, ultramilk, indomilk, bear brand, milo, dancow, ovaltine, good day, nescafe, kapal api, sprite, coca cola, cola, fanta, pepsi, pocari, mizone, isotonik, hydro coco, floridina, pulpy, buavita, nutrisari
      mixue, chatime, momoyo, gulu gulu, kokumi, haus, xing fu tang, tealive
      jajan, jajanan, snack, snek, camilan, cemilan, ngemil, nyemil, takjil, gorengan, keripik, kripik, kerupuk, krupuk, chitato, lays, qtela, taro, cheetos, doritos, pringles, potabee, kusuka, basreng, makaroni, popcorn, kacang, kuaci
      biskuit, wafer, oreo, tango, beng beng, cookies, kukis, malkist, astor, pocky, silverqueen, cadbury, kitkat, coklat, cokelat, chocolate, permen, yupi, marshmallow, puding, pudding, jelly, agar agar, yogurt, yoghurt, dessert, mochi
      roti, donat, donut, jco, dunkin, breadtalk, bakery, croissant, pastry, brownies, brownis, bolu, kue, cake, cheesecake, tart, tiramisu, macaron, pancake, waffle, wafel, crepes, churros, martabak, terang bulan, terbul, pukis, serabi, surabi, klepon, onde onde, lemper, arem arem
      risoles, risol, lumpia, pastel, bakwan, ote ote, mendoan, cireng, cilok, cimol, cilor, pentol, sempol, batagor, siomay, siomai, tahu bulat, tahu crispy, tahu walik, tahu isi, tahu petis, pisang goreng, pisang keju, pisang coklat, piscok, telur gulung, sosis bakar, bakso bakar, jagung bakar, takoyaki, corndog
      rujak, asinan, manisan, salad buah, sop buah, es krim, eskrim, ice cream, gelato, aice, walls, cornetto, paddle pop
    `),
    tinggal: daftar(`
      kos, kost, kosan, kostan, kos kosan, ngekos, kontrakan, kontrak rumah, sewa, sewa kamar, sewa rumah, asrama, apartemen, apartment, pindahan
      listrik, token, token listrik, pulsa listrik, voucher listrik, pln, air, pdam, gas, tabung gas, elpiji, lpg, galon, aqua galon, cleo galon, le minerale galon, galon air minum, air minum galon, depot air, air isi ulang
      sampah, iuran kebersihan, iuran rt, iuran rw, iuran warga, uang keamanan, jasa kebersihan, goclean
      laundry, laundri, londri, loundry, cuci baju, cuci setrika, cuci kering, setrika, binatu, dry clean
      kasur, bantal, guling, sprei, seprai, seprei, selimut, gorden, korden, tirai, karpet, tikar, keset, lemari, rak, meja, kursi, cermin
      lampu, bohlam, colokan, stop kontak, terminal listrik, kabel roll, kabel olor, kipas, kipas angin, ac, servis ac, service ac, cuci ac, kulkas, servis kulkas, service kulkas, mesin cuci, servis mesin cuci, rice cooker, magic com, magicom, dispenser, kompor
      panci, wajan, teflon, piring, gelas, sendok, garpu, pisau, mangkok, mangkuk, talenan, termos, teko, ember, gayung, sapu, pel, pengki, kemoceng, perabot, perabotan, sikat wc, sedot wc, hanger, gantungan baju, jemuran, raket nyamuk, racun tikus, lem tikus
      tukang, renovasi, genteng, keran, kran, pipa, semen, cat tembok, cat rumah, gembok, kunci kamar, kunci duplikat, duplikat kunci, engsel, paku, obeng, palu
    `),
    transport: daftar(`
      bensin, pertalite, pertamax, bbm, solar, dexlite, shell, pertamina, spbu, pom, parkir, parkiran, valet, tol, toll, etoll, emoney, flazz, brizzi, tapcash
      ojol, ojek, gojek, grab, maxim, indrive, uber, goride, gocar, grabbike, grabcar, bluebird, blue bird, taksi, taxi, nebeng, becak, bentor, angkot, angkutan, lyn, bemo
      bus, busway, transjakarta, trans jakarta, transjatim, trans jatim, transjogja, trans jogja, trans semanggi, wira wiri, feeder, damri, travel, shuttle, mrt, lrt, krl, commuter, komuter, kereta, kai, whoosh, stasiun, terminal
      pesawat, bandara, garuda, garuda indonesia, lion air, citilink, batik air, super air jet, airasia, air asia, pelita air, bagasi, traveloka, tiket com, kapal, feri, ferry, pelni, pelabuhan, penyeberangan, mudik, pulang kampung
      motor, mobil, sepeda, sewa motor, sewa mobil, rental motor, rental mobil, cuci motor, cuci mobil, steam motor, steam mobil, cuci steam
      servis, service, bengkel, oli, ban, velg, kampas, rem, aki, busi, rantai, gir, lampu motor, lampu mobil, lampu sein, spion, knalpot, tambal, tambalban, helm, tune up, spooring, balancing, stnk, bpkb, sim, samsat, ongkos
    `),
    kuliah: daftar(`
      kuliah, kampus, sekolah, kelas, ukt, spp, semester, uang gedung, uang pangkal, daftar ulang, krs, wisuda, toga, yudisium, sidang, seminar, webinar, workshop, pelatihan, bootcamp, kursus, les, bimbel
      toefl, toeic, ielts, eprt, duolingo, udemy, coursera, dicoding, skillshare, ruangguru, zenius, datacamp, myskill, sertifikat, sertifikasi, lomba, kompetisi, olimpiade, pendaftaran, ujian, uts, uas, tryout, try out
      praktikum, modul, makalah, tugas, proposal, jurnal, skripsi, tesis, turnitin, legalisir
      print, ngeprint, ngeprin, prin, printing, tinta printer, fotokopi, fotocopy, fotokopy, photocopy, potokopi, fc, jilid, scan, laminating, cetak
      buku, alat tulis, atk, stationery, pulpen, pensil, bolpoin, bolpen, ballpoint, pena, spidol, stabilo, highlighter, penghapus, setip, penggaris, tipex, tip ex, kertas, hvs, folio, binder, loose leaf, looseleaf, sticky notes, sticky note, post it
      map, stopmap, stofmap, amplop, klip, stapler, staples, isolasi, lakban, selotip, double tip, gunting, cutter, lem, kalkulator, flashdisk, flash disk, gramedia
      jas lab, almamater, almet, pdh, jaket himpunan, kaos himpunan, himpunan, iuran kelas, kas kelas, kas himpunan, ukm, bem, ospek, pkkmb, kkn, study tour, kunjungan industri
    `),
    internet: daftar(`
      pulsa, kuota, kuotaan, paket, paketan, paket data, data internet, internet, internetan, wifi, hotspot, tethering, roaming, warnet, modem, router, mifi, orbit
      indihome, telkomsel, simpati, indosat, im3, xl, axis, smartfren, tri, three, byu, biznet, myrepublic, my republic, first media, firstmedia, iconnet, starlink, kartu perdana, sim card, simcard, kartu sim, esim
      chatgpt, gpt, openai, claude, gemini, copilot, cursor, perplexity, midjourney, grok, deepseek, colab, google ai, google one, google drive, gdrive, icloud, onedrive, dropbox, microsoft 365, office 365, office365, google workspace
      canva, notion, zoom, figma, adobe, photoshop, lightroom, capcut, picsart, grammarly, quillbot, domain, hosting, vps, server, github, vpn, nordvpn, surfshark, antivirus, play store, playstore, app store, telegram premium
    `),
    belanja: daftar(`
      belanja, belanjaan, shopping, checkout, cod, ambil paket, groceries, fashion, sembako, minimarket, supermarket, swalayan, mall, pasar, toko, thrift, thrifting, preloved, distro, butik
      indomaret, indomart, alfamart, alfamidi, lawson, familymart, family mart, superindo, super indo, hypermart, transmart, carrefour, lottemart, lotte mart, lotte grosir, ranch market, guardian, watsons
      mr diy, mrdiy, miniso, kkv, daiso, ikea, informa, ace hardware, azko, uniqlo, zara, hnm, cotton on, bershka, erigo, eiger, adidas, nike, converse, vans, new balance, ventela, ortuseight
      shopee, tokopedia, tokped, lazada, blibli, bukalapak, tiktok shop, tiktokshop, zalora, olx, marketplace
      ongkir, ongkos kirim, jne, jnt, sicepat, anteraja, ninja express, lion parcel, pos indonesia, spx, ekspedisi, kurir, gosend, go send, grab express, grabexpress, kirim paket, kirim barang
      baju, pakaian, kaos, kaus, kemeja, batik, jaket, hoodie, hodie, sweater, sweter, crewneck, cardigan, kardigan, blazer, jas, rok, dress, gamis, kerudung, jilbab, hijab, pashmina, mukena, sarung, peci, kopiah, daster, piyama
      celana, jeans, jins, chino, legging, kolor, boxer, sempak, bra, bh, singlet, jersey, topi, sabuk, ikat pinggang, gesper, dasi, kostum, sepatu, sneakers, sneaker, sandal, sendal, crocs, heels
      tas, ransel, backpack, totebag, tote bag, koper, dompet, kacamata, jam tangan, smartwatch, gelang, kalung, cincin, anting, aksesoris, aksesori, payung, jas hujan, mantel, tumbler, tupperware, botol minum, kotak makan, lunch box
      sabun, sampo, shampoo, shampo, sikat gigi, odol, pasta gigi, pepsodent, mouthwash, listerine, obat kumur, tisu, tissue, tisue, cotton bud, kapas, pembalut, pantyliner, popok, pampers, handuk, gunting kuku, sisir, cukuran, alat cukur, gillette
      deodoran, deodorant, rexona, parfum, perfume, minyak wangi, cologne, pomade, hair tonic, hair oil, minyak rambut, conditioner, kondisioner, cat rambut, hair dryer, hairdryer, catokan
      skincare, skin care, facial wash, face wash, facewash, pembersih wajah, micellar, toner, serum, essence, moisturizer, moisturiser, pelembab, pelembap, sunscreen, sunblock, lotion, handbody, hand body, lulur, scrub, masker wajah, sheet mask
      lipstik, lipstick, lip balm, lipbalm, lip tint, liptint, bedak, cushion, foundation, maskara, mascara, eyeliner, makeup, make up, kosmetik, wardah, emina, somethinc, skintific, garnier, scarlett, kahf, biore, nivea, dettol, lifebuoy
      deterjen, detergen, rinso, soklin, so klin, daia, molto, downy, pewangi, pelembut pakaian, sunlight, wipol, karbol, pemutih, bayclin, kapur barus, kamper, pengharum ruangan, baygon, obat nyamuk, autan, soffell
      hp, handphone, smartphone, iphone, samsung, xiaomi, redmi, oppo, vivo, realme, infinix, poco, laptop, macbook, tablet, ipad, komputer, pc, monitor, keyboard, mouse, mousepad, webcam, printer, kamera, drone
      charger, casan, cas hp, kabel, kabel data, powerbank, power bank, adaptor, headset, earphone, headphone, tws, airpods, speaker, mic, casing, case hp, softcase, tempered glass, anti gores, antigores, micro sd, microsd, memory card, kartu memori, ssd, hardisk, harddisk, usb, tripod, ring light, baterai, batre
      servis hp, service hp, servis laptop, service laptop, ganti lcd, lcd, buket, buket bunga, karangan bunga, papan bunga, bunga mawar, boneka, mainan, makanan kucing, pasir kucing, pakan
    `),
    hiburan: daftar(`
      nonton, bioskop, film, movie, cinema, cgv, xxi, cinepolis, tix id, netflix, disney, hotstar, vidio, viu, hbo, prime video, wetv, iqiyi, streaming, crunchyroll, bstation, bilibili, spotify, joox, apple music, youtube, yt premium
      konser, festival, pensi, teater, pameran, standup, stand up, karaoke, karaokean, clubbing
      game, gim, ngegame, steam, ml, mobile legend, mobile legends, diamond, ff, free fire, pubg, valorant, genshin, honkai, roblox, robux, minecraft, codm, fc mobile, efootball, dota, csgo, ps, rental ps, sewa ps, ps4, ps5, playstation, nintendo, xbox, gacha, battle pass, timezone, time zone, arcade
      komik, manga, manhwa, webtoon, novel, anime, cosplay, action figure, gundam, lego, photocard, album, lightstick, merchandise, merch
      olahraga, futsal, badminton, bulutangkis, bulu tangkis, raket, shuttlecock, minisoccer, mini soccer, sepak bola, basket, voli, tenis, pingpong, padel, golf, renang, berenang, kolam renang, billiard, biliar, bilyar, bowling, skating, lapangan, sewa lapangan, fun run, marathon, maraton, jogging, joging, gowes
      hiking, naik gunung, muncak, pendakian, camping, kemah, mancing, pancing, panahan
      liburan, wisata, healing, piknik, rekreasi, jalan jalan, trip, tour, pantai, kebun binatang, kbs, museum, candi, air terjun, waterpark, waterboom, dufan, ancol, jatim park, jatimpark, taman safari, trans studio, photobooth, photo booth, studio foto, foto studio, escape room, outbound
      hotel, penginapan, homestay, villa, vila, staycation, airbnb, oyo, reddoorz, agoda, glamping, oleh oleh, souvenir, gitar, ukulele, ngedate
    `),
    kesehatan: daftar(`
      obat, apotek, apotik, farmasi, kimia farma, k24, halodoc, alodokter, dokter, klinik, rs, rumah sakit, rsud, puskesmas, igd, ugd, rawat inap, rawat jalan, opname, operasi, berobat, periksa, bpjs
      kontrol gigi, scaling, tambal gigi, cabut gigi, behel, kawat gigi, veneer, bidan, psikolog, psikiater, konseling, terapi, fisioterapi, pijat, urut, refleksi, spa, bekam, akupunktur, kerokan
      cek darah, tes darah, cek lab, tes lab, medical check up, medcheck, rontgen, usg, vaksin, vaksinasi, imunisasi, suntik, infus, swab, antigen, tensi, tensimeter, termometer
      vitamin, suplemen, supplement, whey, creatine, kreatin, enervon, redoxon, imboost, sangobion, neurobion, blackmores, madu, jamu, tolak angin, antangin, minyak kayu putih, minyak telon, minyak angin, freshcare, balsem, koyo, salonpas, counterpain
      panadol, paracetamol, parasetamol, bodrex, paramex, oskadon, decolgen, procold, neozep, ultraflu, mixagrip, sanmol, ibuprofen, asam mefenamat, amoxicillin, antibiotik, promag, mylanta, diapet, entrostop, norit, oralit, vicks, obh, komix, konidin, woods, strepsils, degirol, insto, rohto, tetes mata
      softlens, soft lens, softlense, kacamata minus, lensa kacamata, optik, salep, kalpanax, caladine, cetirizine, betadine, hansaplast, plester, perban, kasa, p3k, hand sanitizer, handsanitizer, masker, kondom, durex, testpack, test pack, pil kb
      gym, ngegym, fitness, fitnes, yoga, pilates, zumba
    `),
    biaya: daftar(`
      biaya, biaya admin, biaya layanan, biaya penanganan, biaya transfer, admin, adm, administrasi, bunga, bunga shopee, denda, pajak, retribusi, ppn, pph, pbb, materai, meterai, tilang, etilang, fee, potongan, provisi, penalti, pinalti, telat bayar, keterlambatan
      iuran tahunan, asuransi, premi, bea cukai, bea masuk, cukai, notaris, skck, paspor
    `),
  },
  masuk: {
    saku: daftar(`
      saku, uang jajan, sangu, kiriman, bulanan, mingguan, ortu, orang tua, orangtua, mama, mamah, mami, papa, papi, ayah, ibu, bapak, bunda, umi, ummi, abi, abah, emak
      nenek, kakek, eyang, mbah, oma, opa, tante, om, pakde, bude, paklik, bulik, beasiswa, kip, kipk, bidikmisi
    `),
    gaji: daftar(`
      gaji, gajian, salary, payroll, upah, honor, honorarium, bayaran, komisi, fee, insentif, tunjangan, lembur, magang, kerja, part time, parttime, jaga toko, jaga stand
      proyek, project, freelance, klien, client, invoice, desain, design, desainer, logo, website, web, ngoding, coding, editing, edit video, ngedit, endorse, endorsement, paid promote, adsense, affiliate, afiliasi
      ngajar, mengajar, les, tutor, mentor, narasumber, asdos, asisten dosen, asisten praktikum, asisten lab, asprak, aslab
    `),
    hadiah: daftar(`
      hadiah, thr, angpao, angpau, bonus, kado, menang, lomba, juara, kompetisi, kejuaraan, sayembara, hackathon, giveaway, give away, doorprize, door prize, undian, reward, ulang tahun, ultah, lebaran
    `),
  },
};

/** Kata yang artinya ikut kata di sebelahnya, seperti "paket nasi" atau "bunga mawar". Baru dipakai kalau tidak ada kata yang lebih jelas. */
export const KATA_UMUM = new Set(
  daftar(`
    warung, tahu, buah, padang, minyak, minum, minuman, sewa, token, air, gas, tukang, piring, gelas, mangkok, mangkuk, motor, mobil, sepeda, kapal, servis, service, sim, ongkos
    kampus, kelas, semester, tugas, cetak, fc, buku, paket, mall, pasar, toko, film, steam, ml, ps, pendaftaran, urut, masker, biaya, bunga, potongan, retribusi
  `),
);

/** Kata yang bisa muncul di catatan apa saja, jadi tidak dipakai saat mencocokkan dengan catatan lama dan nama kategori. */
export const KATA_SAMBUNG = new Set(
  daftar(`
    buat, untuk, utk, sama, dan, dengan, dgn, dari, dr, ke, di, yang, yg, ini, itu, lagi, juga, aja, saja, atau, baru, bekas, isi, ulang, harga, total, sisa, kurang, lebih
    beli, bayar, byr, bayarin, dibayarin, tf, trf, transfer, uang, duit, dana, patungan, titip, ganti, pakai, pake, via, lewat, masuk, keluar, dapat, dapet, dpt, terima
    pagi, siang, sore, malam, tadi, kemarin, hari, minggu, bulan, tahun, bareng, teman, temen, kg, gr, gram, ons, liter, lt, pcs, biji, bungkus, porsi, botol, gelas, lembar, orang, pack
  `),
);

export const PETA_KAMUS = Object.fromEntries(
  Object.entries(KAMUS).map(([arah, isi]) => [arah, new Map(Object.entries(isi).flatMap(([kode, kata]) => kata.map((k): [string, string] => [k, kode])))]),
) as Record<Arah, Map<string, string>>;

export const FRASA_TERPANJANG = Math.max(...Object.values(PETA_KAMUS).flatMap((p) => [...p.keys()].map((k) => k.split(' ').length)));
