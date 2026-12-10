const FESTIVAL = {
  id: "tsuchiura-gion",
  name: "土浦八坂神社祇園祭",
  officialName: null,
  prefecture: "茨城県",
  city: "土浦市",
  areaTag: "ibaraki",
  constantInfo: {
    schedulePattern: "毎年7月20日以降の最初の金・土・日曜日",
    features: {
      hasDashi: true,
      hasMikoshi: true,
      hasDanceOnDashi: null,
      hasParade: true,
      highlightTime: "night",
      hayashiNote: null
    },
    access: {
      nearestStation: "JR常磐線 土浦駅（徒歩約10分）"
    },
    mapReference: {
      label: "八坂神社",
      pointType: "shrine",
      query: "八坂神社 茨城県土浦市真鍋5丁目9-1",
      lat: 36.098377,
      lng: 140.200302,
      mapUrl: "https://www.google.com/maps/search/?api=1&query=八坂神社+茨城県土浦市真鍋5丁目9-1",
      note: "八坂神社は土浦祇園祭の中心となる神社です。"
    },
    highlightComment: null,
    atmosphereMedia: [],
    backgroundImage: {
      type: "youtube",
      contentId: "a8WPmQ420EI",
      sourceUrl: "https://www.youtube.com/watch?v=a8WPmQ420EI",
      publisher: "めだか赤井",
      publisherType: "individual",
      checkedDate: "2026-07-29",
      note: "山車巡行の様子でサムネイルに文字オーバーレイがない。背景素材としてのみ採用（atmosphereMediaは空配列のまま）。"
    },
    confirmation: {
      verified: true,
      confirmedDate: "2026-07-28",
      sources: [
        "https://www.tuchiura-yasakajinja.com/",
        "https://npo-kirara.org/event/6998.html"
      ]
    }
  },
  yearlyInfo: [
    {
      year: 2026,
      eventStatus: "ended",
      dates: ["2026-07-24", "2026-07-25", "2026-07-26"],
      access: {
        hasParking: null,
        parkingNote: "駐車場情報は今回確認できなかった。"
      },
      confirmation: {
        confirmedDate: "2026-07-28",
        sources: ["https://www.tuchiura-yasakajinja.com/"],
        note: "神社公式サイトの「7月20日以降の金土日」という恒常パターンによる確認。"
      }
    }
  ]
};
