const FESTIVAL = {
  id: "sanja-matsuri",
  name: "三社祭",
  officialName: "浅草神社例大祭",
  prefecture: "東京都",
  city: "台東区",
  areaTag: "tokyo",
  constantInfo: {
    commonsPhoto: {"file": "三之宮神輿宮出し.JPG", "page": "https://commons.wikimedia.org/wiki/File:%E4%B8%89%E4%B9%8B%E5%AE%AE%E7%A5%9E%E8%BC%BF%E5%AE%AE%E5%87%BA%E3%81%97.JPG", "artist": "江戸村のとくぞう (Edomura no Tokuzo)", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/15/%E4%B8%89%E4%B9%8B%E5%AE%AE%E7%A5%9E%E8%BC%BF%E5%AE%AE%E5%87%BA%E3%81%97.JPG/960px-%E4%B8%89%E4%B9%8B%E5%AE%AE%E7%A5%9E%E8%BC%BF%E5%AE%AE%E5%87%BA%E3%81%97.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", "width": 2144, "height": 1424, "article": "三社祭", "checked": "2026-12-15"},
    schedulePattern: "毎年5月第3金曜日〜日曜日",
    features: {
      hasDashi: false,
      hasMikoshi: true,
      hasDanceOnDashi: "n/a",
      hasParade: "n/a",
      highlightTime: "both",
      hayashiNote: "金曜日には大行列と、東京都無形民俗文化財のびんざさら舞が奉納される。"
    },
    access: { nearestStation: "東京メトロ銀座線・都営浅草線・東武線 浅草駅" },
    mapReference: {
      label: "浅草神社",
      lat: 35.714907,
      lng: 139.797461,
      geoSource: "osm",
      pointType: "shrine",
      query: "浅草神社 東京都台東区",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=浅草神社+東京都台東区",
      note: "本社神輿は浅草神社から氏子44町を渡御します。"
    },
    mikoshiHighlight: {
      summary: "本社神輿3基が早朝に宮出しし、各町を渡って夕方から順次、浅草神社へ宮入りする。",
      viewingSpot: null,
      timings: [
        { year: 2026, date: "2026-05-17", time: "7:00", label: "本社神輿の宮出し（浅草神社境内・浅草寺境内）" },
        { year: 2026, date: "2026-05-17", time: "19:00頃から", label: "本社神輿の宮入（順次。順序は当日の進行で変わる）" }
      ],
      sources: [
        "https://www.sanjasama.jp/detail260517miyadashi.html",
        "https://www.sanjasama.jp/detail260517miyatogyo.html",
        "https://www.sanjasama.jp/detail260517miyairi.html"
      ],
      confirmedOn: "2026-11-09"
    },
    highlightComment: "本社神輿3基が早朝に同時に宮出しされ、浅草の氏子44町を一日かけて渡御する。",
    atmosphereMedia: [{
      type: "youtube",
      url: "https://www.youtube.com/watch?v=JmGPsdiM3Z0",
      contentId: "JmGPsdiM3Z0",
      title: "令和8年 浅草神社例大祭 三社祭",
      publisher: "台東区公式チャンネル",
      publisherType: "government",
      purpose: "festival_atmosphere",
      publishedYear: 2026,
      checkedDate: "2026-07-30"
    }],
    backgroundImage: {
      type: "youtube",
      contentId: "JmGPsdiM3Z0",
      sourceUrl: "https://www.youtube.com/watch?v=JmGPsdiM3Z0",
      publisher: "台東区公式チャンネル",
      publisherType: "government",
      checkedDate: "2026-08-27",
      note: "令和8年の三社祭本体を示す公式動画のサムネイルを背景素材に転用。神輿が主役として判別しやすい。"
    },
    confirmation: {
      verified: true,
      confirmedDate: "2026-07-30",
      sources: ["https://www.sanjasama.jp/", "https://www.sanjasama.jp/detail260517miyatogyo.html"]
    }
  },
  yearlyInfo: [{
    year: 2026,
    eventStatus: "ended",
    dates: ["2026-05-15", "2026-05-16", "2026-05-17"],
    access: { hasParking: false, parkingNote: "専用駐車場の公式案内は確認できない。公共交通機関の利用を前提とする。" },
    confirmation: {
      confirmedDate: "2026-07-30",
      sources: ["https://www.sanjasama.jp/", "https://www.sanjasama.jp/detail260517miyadashi.html", "https://www.sanjasama.jp/detail260517miyairi.html"],
      note: "公式日程で5月15日〜17日の主要行事と、本社神輿3基の宮出し・各町渡御・宮入りを確認。"
    }
  }]
};
