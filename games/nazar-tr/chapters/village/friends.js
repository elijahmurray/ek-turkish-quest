/* ================= friendship events: when someone in Çamlıköy reaches 3 hearts with you, they say so (a STORY beat, once).
   The engine's friendship goals (engine/core/goals.js, `friend:<id>`) count the hearts; these are the warm moments that go with
   them. Shown by storyNext() the next time nothing else is open, while you're in the village. Plain A2 Turkish, no tokens. ================= */
const FRIEND_BEATS = {
  ayse: [['Biliyor musun, artık seni ailemden biri gibi görüyorum.', 'You know, I see you as one of the family now.'], ['Kapım sana her zaman açık. Acıkınca gel, tamam mı?', 'My door is always open to you. Come by when you’re hungry, okay?']],
  muhtar: [['İlk geldiğinde seni tanımıyordum. Şimdi köyümüzün bir parçasısın.', 'When you first came, I didn’t know you. Now you’re part of our village.'], ['Bir derdin olursa önce bana gel.', 'If you ever have a problem, come to me first.']],
  erol: [['Bu yolda çok yolcu taşıdım ama sen başkasın.', 'I’ve driven a lot of passengers on this road, but you’re different.'], ['Ön koltuk artık senin. Arkadaşlar önde oturur!', 'The front seat is yours now. Friends sit up front!']],
  mehmet: [['Sabahın ilk ekmeğini artık sana ayırıyorum, haberin olsun.', 'I’m keeping the first bread of the morning for you now, just so you know.'], ['Sıcak sıcak ye, afiyet olsun!', 'Eat it while it’s warm. Enjoy!']],
  hasan: [['Nermin de böyle gelirdi. Çayını içer, hikâye anlatırdı.', 'Nermin used to come by like this too. She’d drink her tea and tell stories.'], ['Senin çayın benden. Arkadaştan para alınmaz.', 'Your tea is on me. You don’t take money from a friend.']],
  huseyin: [['Dükkânda ne istersen söyle, senin için bulurum.', 'Tell me whatever you need from the shop. I’ll find it for you.'], ['Sen artık müşteri değilsin, dostsun.', 'You’re not a customer anymore. You’re a friend.']],
  ali: [['Yarın maçımız var. Benim takımımda oynar mısın?', 'We have a match tomorrow. Will you play on my team?'], ['Sen benim en iyi arkadaşımsın! Ama gol atmayı öğrenmen lazım.', 'You’re my best friend! But you need to learn to score goals.']],
  kemal: [['Bugün balık çok güzel. En güzelini sana ayırdım.', 'The fish is really good today. I saved the best one for you.'], ['Bir gün seni de denize götüreceğim, söz.', 'One day I’ll take you out to sea too. I promise.']],
  fadime: [['Bahçemin domatesleri en tatlısıdır. Al, bunlar senin.', 'My garden’s tomatoes are the sweetest. Here, these are yours.'], ['Artık torunum gibisin, bilesin.', 'You’re like a grandchild to me now, I want you to know.']],
  yusuf: [['Arılar artık seni tanıyor. Korkma, sokmazlar.', 'The bees know you now. Don’t worry, they won’t sting.'], ['Bu kavanoz bal senin. Dostluğumuza!', 'This jar of honey is yours. To our friendship!']],
};
for (const [id, lines] of Object.entries(FRIEND_BEATS)) if (NPC[id]) STORY.push({ id: `friend:${id}`, n: id, when: () => hearts(id) >= 3 && areaTop() === 'village', pages: lines.map(l => ['n', l[0], l[1]]) });
