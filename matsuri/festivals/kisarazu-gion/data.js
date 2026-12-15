const FESTIVAL = {
  id: "kisarazu-gion",
  name: "木更津祇園祭",
  officialName: "八剱八幡神社例大祭",
  prefecture: "千葉県",
  city: "木更津市",
  areaTag: "chiba",
  constantInfo: {
    schedulePattern: "例年7月10日前後の3日間",
    features: {
      hasDashi: false,
      hasMikoshi: true,
      hasDanceOnDashi: "n/a",
      hasParade: "n/a",
      highlightTime: null,
      hayashiNote: "木更津ばやし（千葉県指定無形文化財）。"
    },
    access: {
      nearestStation: "JR内房線 木更津駅（西口から徒歩約3分）"
    },
    mapReference: {
      label: "八剱八幡神社",
      lat: 35.381191,
      lng: 139.923484,
      geoSource: "osm",
      pointType: "shrine",
      query: "八剱八幡神社 千葉県木更津市富士見1丁目6-15",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=八剱八幡神社+千葉県木更津市富士見1丁目6-15",
      note: "八剱八幡神社は木更津祇園祭の中心となる神社です。"
    },
    mikoshiHighlight: {
      summary: "関東一の大神輿といわれる、重さ約1.5トンの神輿が巡行する。",
      viewingSpot: null,
      timings: [
        { year: 2026, date: "2026-07-11", time: null, label: "大神輿巡幸（7月11日・12日）" }
      ],
      sources: [
        "https://maruchiba.jp/event/detail_11429.html"
      ],
      confirmedOn: "2026-11-09"
    },
    highlightComment: "約170年前に造られた「関東随一の二天棒」、重さ1.5トンの大神輿が「関東三大神輿」の一つとして渡御する。",
    atmosphereMedia: [],
    confirmation: {
      verified: true,
      confirmedDate: "2026-07-28",
      sources: [
        "https://maruchiba.jp/event/detail_11429.html",
        "https://maruchiba.jp/spot/detail_10315.html"
      ]
    }
  },
  yearlyInfo: [
    {
      year: 2026,
      eventStatus: "ended",
      dates: ["2026-07-10", "2026-07-11", "2026-07-12"],
      access: {
        hasParking: true,
        parkingNote: "八剱八幡神社境内に乗用車40台・大型バス2台分の無料駐車場あり。周辺に民間駐車場複数。"
      },
      confirmation: {
        confirmedDate: "2026-07-28",
        sources: ["https://maruchiba.jp/event/detail_11429.html"],
        note: "千葉県公式観光サイトで直接確認。7/10=本殿祭、7/11・12=大神輿巡幸。"
      }
    }
  ]
};
