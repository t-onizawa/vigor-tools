(function () {
  const festival = FESTIVAL;

  // 年越し表示：今年の分が終わった祭りは、日付を出さず「例年開催」にする（日付データは書き換えない）。
  // 判定は scripts/lib/annual.js と shared/festival-list.js に同じものがある。変更するときは3箇所を揃える。
  const TODAY_JST = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(new Date());
  const THIS_YEAR = Number(TODAY_JST.slice(0, 4));
  function annualPhrase(pattern) {
    let p = String(pattern || "").normalize("NFKC").trim();
    p = p.replace(/\([^)]*\)/g, "").trim();
    p = p.replace(/^(毎年|例年)/, "").replace(/(に開催|開催|固定)$/, "").trim();
    p = p.replace(/(頃|ごろ)$/, "");
    if (!p) return null;
    if (/^(春|夏|秋|冬)$/.test(p)) return p;
    if (/^\d{1,2}月[0-9月日第一二三四上中下旬末最終土曜金・〜~とそ前の翌初からの間]*$/.test(p) && !/第.*第/.test(p)) return p;
    return null;
  }
  function pickYearlyInfo(list, year) {
    const valid = (list || []).filter((e) => e && Number.isFinite(e.year));
    return valid.find((e) => e.year === year)
      || valid.filter((e) => e.year > year).sort((a, b) => a.year - b.year)[0]
      || valid.sort((a, b) => b.year - a.year)[0]
      || list[0];
  }
  const currentYear = pickYearlyInfo(festival.yearlyInfo, THIS_YEAR);
  const ANNUAL_CORE = document.documentElement.lang !== "en"
    && currentYear.eventStatus === "ended"
    && currentYear.year < THIS_YEAR
    ? annualPhrase(festival.constantInfo.schedulePattern)
    : null;
  const features = festival.constantInfo.features;
  const LOCALE = document.documentElement.lang === "en" ? "en" : "ja";
  const EN = LOCALE === "en" && typeof UI_STRINGS_EN !== "undefined" ? UI_STRINGS_EN : null;
  const translation = LOCALE === "en" && typeof FESTIVAL_TRANSLATION_EN !== "undefined"
    ? FESTIVAL_TRANSLATION_EN
    : null;
  const festivalName = translation?.name || festival.name;
  const festivalOfficialName = translation?.officialName || festival.officialName;
  const festivalPrefecture = translation?.location?.prefecture || festival.prefecture;
  const festivalCity = translation?.location?.city || festival.city;
  const festivalHighlightComment = translation?.highlightComment || festival.constantInfo.highlightComment;
  const festivalHayashiNote = translation && Object.prototype.hasOwnProperty.call(translation, "hayashiNote")
    ? translation.hayashiNote
    : features.hayashiNote;
  const festivalNearestStation = translation?.access?.nearestStation || festival.constantInfo.access.nearestStation;
  const festivalParkingNote = translation?.access?.parkingNote || currentYear.access.parkingNote;
  const festivalMapReference = festival.constantInfo.mapReference
    ? {
        ...festival.constantInfo.mapReference,
        label: translation?.mapReference?.label || festival.constantInfo.mapReference.label,
        note: translation?.mapReference?.note || festival.constantInfo.mapReference.note
      }
    : null;
  const festivalSchedule = translation?.schedule || currentYear.schedule;
  const sharedBasePath = LOCALE === "en" ? "../../../shared" : "../../shared";

  const eventStatusLabels = {
    confirmed: "開催確認済み",
    scheduled_pending_official: "開催予定・公式詳細待ち",
    off_year: "陰祭年（本祭なし）",
    unconfirmed: "未確認",
    cancelled: "中止",
    postponed: "延期",
    ended: "終了",
    annual: "例年開催"
  };
  Object.assign(eventStatusLabels, EN?.eventStatusLabels || {});

  const eventStatusDateText = {
    confirmed: {
      heading: (year) => `${year}年の開催日`
    },
    scheduled_pending_official: {
      heading: (year) => `${year}年の開催予定`,
      note: "公式の詳細発表を確認中です"
    },
    off_year: {
      heading: (year) => `${year}年の開催について`,
      note: "本祭りは実施されない陰祭年です"
    },
    unconfirmed: {
      heading: (year) => `${year}年の開催情報`,
      note: "日程は未確認です"
    },
    cancelled: {
      heading: (year) => `${year}年の開催予定`,
      note: "この開催は中止になりました"
    },
    postponed: {
      heading: (year) => `${year}年の開催予定`,
      note: "この開催は延期になりました"
    },
    ended: {
      heading: (year) => `${year}年の開催実績`,
      note: "この開催は終了しました"
    },
    annual: {
      heading: () => "開催時期"
    }
  };
  Object.assign(eventStatusDateText, EN?.eventStatusDateText || {});

  function isEventStatusPastDue(yearlyInfo) {
    const dates = yearlyInfo && Array.isArray(yearlyInfo.dates) ? yearlyInfo.dates : [];
    if (dates.length === 0) {
      return false;
    }
    const lastDate = dates[dates.length - 1];
    const lastDateEnd = new Date(`${lastDate}T23:59:59+09:00`).getTime();
    return Number.isFinite(lastDateEnd) && lastDateEnd < Date.now();
  }

  function getEffectiveEventStatus(yearlyInfo) {
    const status = yearlyInfo && yearlyInfo.eventStatus;
    if (
      (status === "confirmed" || status === "scheduled_pending_official") &&
      isEventStatusPastDue(yearlyInfo)
    ) {
      return "ended";
    }
    return status;
  }

  const effectiveEventStatus = ANNUAL_CORE ? "annual" : getEffectiveEventStatus(currentYear);

  const highlightTimeLabels = {
    morning: "朝",
    daytime: "昼",
    day: "昼",
    evening: "夕方",
    night: "夜",
    both: "昼・夜"
  };
  Object.assign(highlightTimeLabels, EN?.highlightTimeLabels || {});

  const FEATURE_DEFS = [
    { key: "dashi", ja: "山車", value: features.hasDashi },
    { key: "mikoshi", ja: "神輿", value: features.hasMikoshi },
    { key: "odori", ja: "踊り", value: features.hasDanceOnDashi },
    { key: "hikimawashi", ja: "曳き回し", value: features.hasParade }
  ];

  function byId(id) {
    return document.getElementById(id);
  }

  function setText(id, text) {
    byId(id).textContent = text;
  }

  function sendGaEvent(name, params) {
    try {
      if (typeof window.gtag === "function") {
        window.gtag("event", name, params);
      }
    } catch (err) {
      // 計測失敗はUIに影響させないため握りつぶす
    }
  }

  async function loadExperienceTags() {
    try {
      const res = await fetch(`${sharedBasePath}/experience-tags.js`);
      if (!res.ok) return null;
      const src = await res.text();
      const factory = new Function(`${src}\nreturn EXPERIENCE_TAGS;`);
      return factory();
    } catch (err) {
      console.warn("[festival-detail] experience-tags.jsの読み込みに失敗", err);
      return null;
    }
  }

  async function renderExperienceTag(festivalId) {
    const tags = await loadExperienceTags();
    const label = tags && tags[festivalId];
    if (!label) {
      return;
    }
    const prefectureEl = byId("festival-prefecture");
    if (!prefectureEl || !prefectureEl.parentElement) {
      return;
    }
    const chip = document.createElement("p");
    chip.className = "experience-tag-chip";
    chip.textContent = EN?.experienceTags?.[label] || label;
    prefectureEl.insertAdjacentElement("afterend", chip);
  }

  async function loadPrefectureHubSlugs() {
    try {
      const res = await fetch(`${sharedBasePath}/prefecture-hub-slugs.js`);
      if (!res.ok) return [];
      const src = await res.text();
      const factory = new Function(`${src}\nreturn PREFECTURE_HUB_SLUGS;`);
      return factory();
    } catch (err) {
      console.warn("[festival-detail] prefecture-hub-slugs.jsの読み込みに失敗", err);
      return [];
    }
  }

  async function loadRegionHubMap() {
    try {
      const res = await fetch(`${sharedBasePath}/region-hub-slugs.js`);
      if (!res.ok) return {};
      const src = await res.text();
      const factory = new Function(`${src}\nreturn REGION_HUB_MAP;`);
      return factory();
    } catch (err) {
      console.warn("[festival-detail] region-hub-slugs.jsの読み込みに失敗", err);
      return {};
    }
  }

  async function renderBreadcrumb(currentFestival) {
    const header = document.querySelector(".festival-header");
    if (!header) return;

    const homeHref = LOCALE === "en" ? "../../../" : "../../";
    const [regionMap, prefectureHubSlugs] = await Promise.all([
      loadRegionHubMap(),
      loadPrefectureHubSlugs()
    ]);
    const hubSlugSet = new Set(prefectureHubSlugs);
    const region = regionMap[currentFestival.areaTag];
    const hasPrefectureHub = hubSlugSet.has(currentFestival.areaTag);

    const nav = document.createElement("nav");
    nav.className = "detail-breadcrumb";
    nav.setAttribute("aria-label", "パンくずリスト");

    const list = document.createElement("ol");
    nav.append(list);

    const addItem = (label, href) => {
      const li = document.createElement("li");
      if (href) {
        const link = document.createElement("a");
        link.href = href;
        link.textContent = label;
        li.append(link);
      } else {
        li.setAttribute("aria-current", "page");
        li.textContent = label;
      }
      list.append(li);
    };

    addItem("ホーム", homeHref);
    if (region) {
      addItem(`${region.label}の祭り`, `../../regions/${region.slug}/`);
    }
    if (hasPrefectureHub) {
      addItem(`${currentFestival.prefecture}の祭り`, `../../prefectures/${currentFestival.areaTag}/`);
    }
    addItem(festivalName);

    header.insertBefore(nav, header.firstChild);
  }

  function formatDate(dateText) {
    const date = new Date(`${dateText}T00:00:00+09:00`);
    return new Intl.DateTimeFormat(
      LOCALE === "en" ? "en-US" : "ja-JP",
      LOCALE === "en"
        ? { year: "numeric", month: "short", day: "numeric", weekday: "short", timeZone: "Asia/Tokyo" }
        : { year: "numeric", month: "numeric", day: "numeric", weekday: "short", timeZone: "Asia/Tokyo" }
    ).format(date);
  }

  function formatDateList(dates) {
    const runs = [];
    let runStart = 0;

    for (let i = 1; i <= dates.length; i++) {
      const isLast = i === dates.length;
      const isConsecutive =
        !isLast &&
        new Date(`${dates[i]}T00:00:00+09:00`) - new Date(`${dates[i - 1]}T00:00:00+09:00`) === 86400000;

      if (!isConsecutive) {
        runs.push(dates.slice(runStart, i));
        runStart = i;
      }
    }

    if (runs.length > 4) {
      if (LOCALE === "en") {
        return `${formatDate(dates[0])}${EN.labels.dateRangeSeparator}${formatDate(dates[dates.length - 1])} (${EN.labels.multipleDateCount(dates.length)})`;
      }
      return `${formatDate(dates[0])}〜${formatDate(dates[dates.length - 1])}（全${dates.length}回）`;
    }

    return runs
      .map((run) => {
        if (run.length < 2) return formatDate(run[0]);
        const separator = LOCALE === "en" ? EN.labels.dateRangeSeparator : "〜";
        return `${formatDate(run[0])}${separator}${formatDate(run[run.length - 1])}`;
      })
      .join(LOCALE === "en" ? EN.labels.dateListSeparator : " / ");
  }

  function createColorFeatureBadge(label, value, key) {
    if (value !== true) return null;
    const item = document.createElement("div");
    item.className = "feature-badge-color";

    const icon = document.createElement("span");
    icon.className = "feature-badge-color-icon";
    const img = document.createElement("img");
    img.src = `${sharedBasePath}/icons/section-feature-${key}.png`;
    img.alt = "";
    icon.append(img);

    const labelEl = document.createElement("span");
    labelEl.className = "feature-badge-color-label";
    labelEl.textContent = label;

    const valueEl = document.createElement("span");
    valueEl.className = "feature-badge-color-value";
    valueEl.textContent = availabilityState(value).label;

    item.append(icon, labelEl, valueEl);
    return item;
  }

  const HIGHLIGHT_TIME_PILLS = [
    { keys: ["morning"], ja: "朝" },
    { keys: ["daytime", "day"], ja: "昼" },
    { keys: ["evening"], ja: "夕方" },
    { keys: ["night"], ja: "夜" },
    { keys: ["both"], ja: "両方" }
  ];

  function createHighlightTimeRow(value) {
    const wrap = document.createElement("div");
    wrap.className = "highlight-time-row";

    const label = document.createElement("span");
    label.className = "highlight-time-row-label";
    label.textContent = EN?.featureLabels?.highlights || "見どころの時間帯";
    wrap.append(label);

    const pills = document.createElement("div");
    pills.className = "highlight-time-pills";
    HIGHLIGHT_TIME_PILLS.forEach((def) => {
      const pill = document.createElement("span");
      pill.className = "highlight-time-pill";
      pill.textContent = EN?.highlightTimeLabels?.[def.keys[0]] || def.ja;
      if (def.keys.includes(value)) pill.classList.add("is-active");
      pills.append(pill);
    });
    wrap.append(pills);

    return wrap;
  }

  function createDetailItem(term, value, note) {
    const item = document.createElement("div");
    item.className = "detail-item";

    const termEl = document.createElement("span");
    termEl.className = "detail-term";
    termEl.textContent = term;

    const valueEl = document.createElement("span");
    valueEl.className = "detail-value";
    valueEl.textContent = value;

    item.append(termEl, valueEl);

    if (note) {
      const noteEl = document.createElement("p");
      noteEl.className = "detail-note";
      noteEl.textContent = note;
      item.append(noteEl);
    }

    return item;
  }

  function parkingLabel(value) {
    return availabilityState(value).label;
  }

  function availabilityState(value) {
    if (value === true) {
      return { label: EN?.availability?.yes || "あり", className: "is-yes" };
    }
    if (value === false) {
      return { label: EN?.availability?.no || "なし", className: "is-no" };
    }
    if (value === "n/a") {
      return { label: EN?.availability?.na || "該当なし", className: "is-na" };
    }
    return { label: EN?.availability?.unknown || "未確認", className: "is-unknown" };
  }

  function createSourceBlock(title, confirmation, category) {
    const fragment = document.createDocumentFragment();

    const titleEl = document.createElement("p");
    titleEl.className = "source-title";
    titleEl.textContent = title;

    const metaEl = document.createElement("p");
    metaEl.className = "source-meta";
    metaEl.textContent = EN?.labels?.confirmedDate
      ? EN.labels.confirmedDate(confirmation.confirmedDate)
      : `確認日：${confirmation.confirmedDate}`;

    const listEl = document.createElement("ul");
    listEl.className = "source-list";

    confirmation.sources.forEach((source) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = source;
      link.textContent = source;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.addEventListener("click", () => {
        // 暫定名称：official_site_clickは出典・情報源リンク全般が対象で、公式サイト専用ではない。
        // 出典種別はデータに構造化フィールドがないため、推測せずunknownを送る。
        sendGaEvent("official_site_click", {
          festival_slug: festival.id,
          festival_name: festivalName,
          source_type: "unknown",
          source_label: category,
          link_url: link.href
        });
      });
      item.append(link);
      listEl.append(item);
    });

    fragment.append(titleEl, metaEl, listEl);

    if (confirmation.note && LOCALE !== "en") {
      const noteEl = document.createElement("p");
      noteEl.className = "source-note";
      noteEl.textContent = confirmation.note;
      fragment.append(noteEl);
    }

    return fragment;
  }

  function renderAtmosphereMedia(mediaItems) {
    const section = byId("atmosphere-media-section");
    const galleryItems = mediaItems ? mediaItems.slice(0, 3) : [];
    const media = galleryItems[0];

    if (!section) {
      return;
    }

    if (!media) {
      section.remove();
      return;
    }

    try {
      setText(
        "atmosphere-media-notice",
        EN?.labels?.pastAtmosphere
          ? EN.labels.pastAtmosphere(media.publishedYear)
          : `過去開催時の様子（${media.publishedYear}年）`
      );
      setText(
        "atmosphere-media-meta",
        EN?.labels?.mediaMeta
          ? EN.labels.mediaMeta(media.publisher, media.checkedDate)
          : `公開元：${media.publisher} ／ 確認日：${media.checkedDate}`
      );

      const mediaLink = byId("atmosphere-media-link");
      mediaLink.href = media.url;

      if (media.type === "youtube") {
        mediaLink.addEventListener("click", () => {
          sendGaEvent("atmosphere_youtube_click", {
            festival_slug: festival.id,
            festival_name: festivalName,
            content_id: media.contentId,
            link_url: mediaLink.href
          });
        });

        const iframe = document.createElement("iframe");
        iframe.src = `https://www.youtube.com/embed/${media.contentId}`;
        iframe.title = media.title;
        iframe.loading = "lazy";
        iframe.allow =
          "accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        iframe.allowFullscreen = true;

        byId("atmosphere-media-frame").append(iframe);
        renderAtmosphereMediaGallery(galleryItems.slice(1));
        section.hidden = false;
      } else {
        section.remove();
      }
    } catch (err) {
      console.warn("[festival-detail] atmosphereMediaの描画に失敗", err);
      section.remove();
    }
  }

  function setupAccordionDefaultOpen() {
    document.querySelectorAll("details.accordion-section").forEach((section) => {
      section.open = section.dataset.accordionSection !== "sources";
    });
  }

  function fixBackLinkHref() {
    const header = document.querySelector(".festival-header");
    const backLink = header ? header.querySelector(".back-link") : null;
    const backLinkAnchor = backLink ? backLink.querySelector("a") : null;
    if (backLinkAnchor) {
      backLinkAnchor.href = LOCALE === "en" ? "../../../" : "../../";
    }
  }

  const HERO_TAG_MODIFIERS = {
    dashi: "dashi",
    mikoshi: "mikoshi",
    odori: "odori",
    hikimawashi: "hikimawashi"
  };

  function renderHeroFeatureTags(featureDefs, highlightTime) {
    const header = document.querySelector(".festival-header");
    if (!header) return;

    const trueTags = featureDefs.filter((def) => def.value === true);
    if (trueTags.length === 0 && !highlightTime) return;

    const row = document.createElement("div");
    row.className = "hero-feature-tags";

    trueTags.forEach((def) => {
      const tag = document.createElement("span");
      const modifier = HERO_TAG_MODIFIERS[def.key];
      tag.className = modifier ? `hero-feature-tag hero-feature-tag--${modifier}` : "hero-feature-tag";
      tag.textContent = EN?.featureLabels?.[def.key] || def.ja;
      row.append(tag);
    });

    if (highlightTime === "night" || highlightTime === "both") {
      const tag = document.createElement("span");
      tag.className = "hero-feature-tag hero-feature-tag--night";
      tag.textContent = EN?.featureLabels?.nightHighlight || "夜が見どころ";
      row.append(tag);
    }

    header.append(row);
  }

  function applyHeroHeader(backgroundImage) {
    const header = document.querySelector(".festival-header");
    if (!header) {
      return;
    }

    const media = backgroundImage;
    if (!media || media.type !== "youtube") {
      return;
    }

    header.classList.add("has-hero");

    const background = document.createElement("div");
    background.className = "hero-background";
    background.style.backgroundImage = `url(https://i.ytimg.com/vi/${media.contentId}/${media.thumbnailVariant || "hqdefault"}.jpg)`;
    header.prepend(background);
  }

  function createAtmosphereMediaGalleryItem(media) {
    const item = document.createElement("div");
    item.className = "media-gallery-item";

    const thumb = document.createElement("button");
    thumb.className = "media-gallery-thumb";
    thumb.type = "button";
    thumb.setAttribute(
      "aria-label",
      EN?.labels?.playVideo ? EN.labels.playVideo(media.title) : `動画を再生：${media.title}`
    );

    const image = document.createElement("img");
    image.src = `https://i.ytimg.com/vi/${media.contentId}/${media.thumbnailVariant || "hqdefault"}.jpg`;
    image.alt = "";
    image.loading = "lazy";

    const playIcon = document.createElement("span");
    playIcon.className = "media-gallery-play-icon";
    playIcon.setAttribute("aria-hidden", "true");

    thumb.append(image, playIcon);

    thumb.addEventListener("click", () => {
      sendGaEvent("atmosphere_youtube_click", {
        festival_slug: festival.id,
        festival_name: festivalName,
        content_id: media.contentId,
        link_url: `https://www.youtube.com/watch?v=${media.contentId}`
      });

      const iframe = document.createElement("iframe");
      iframe.className = "media-gallery-embed";
      iframe.src = `https://www.youtube.com/embed/${media.contentId}`;
      iframe.title = media.title;
      iframe.allow =
        "accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;

      thumb.replaceWith(iframe);
    });

    const caption = document.createElement("p");
    caption.className = "media-gallery-caption";
    caption.textContent = EN?.labels?.pastAtmosphere
      ? EN.labels.pastAtmosphere(media.publishedYear)
      : `過去開催時の様子（${media.publishedYear}年）`;

    const meta = document.createElement("p");
    meta.className = "media-gallery-meta";
    meta.textContent = EN?.labels?.mediaMeta
      ? EN.labels.mediaMeta(media.publisher, media.checkedDate)
      : `${media.publisher} ／ 確認日：${media.checkedDate}`;

    const link = document.createElement("a");
    link.className = "media-gallery-link";
    link.href = media.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = EN?.labels?.youtubeLink || "YouTubeで見る →";
    link.addEventListener("click", () => {
      sendGaEvent("atmosphere_youtube_click", {
        festival_slug: festival.id,
        festival_name: festivalName,
        content_id: media.contentId,
        link_url: link.href
      });
    });

    item.append(thumb, caption, meta, link);
    return item;
  }

  function renderAtmosphereMediaGallery(mediaItems) {
    const gallery = byId("atmosphere-media-gallery");

    if (!gallery) {
      return;
    }

    const galleryItems = mediaItems.filter((media) => media.type === "youtube");

    if (!galleryItems.length) {
      gallery.hidden = true;
      gallery.replaceChildren();
      return;
    }

    gallery.replaceChildren();
    galleryItems.forEach((media) => {
      gallery.append(createAtmosphereMediaGalleryItem(media));
    });
    gallery.hidden = false;
  }

  function buildOsmEmbedUrl(lat, lng) {
    const delta = 0.006;
    const bbox = [lng - delta, lat - delta, lng + delta, lat + delta].join(",");
    return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat}%2C${lng}`;
  }

  function renderMapReference(mapReference, festivalName) {
    const section = byId("map-section");

    if (!section) {
      return;
    }

    if (!mapReference) {
      section.remove();
      return;
    }

    try {
      const mapFrame = byId("map-frame");
      mapFrame.replaceChildren();
      const hasCoordinates = typeof mapReference.lat === "number" && typeof mapReference.lng === "number";
      mapFrame.hidden = !hasCoordinates;
      if (hasCoordinates) {
        const iframe = document.createElement("iframe");
        iframe.className = "map-preview";
        iframe.src = buildOsmEmbedUrl(mapReference.lat, mapReference.lng);
        iframe.title = `${festivalName}の地図`;
        iframe.loading = "lazy";
        mapFrame.append(iframe);
        // 地図データの出典表記（ODbL）。埋め込み内の表記に加えて、ページ上にも明示する
        if (!document.getElementById("map-osm-credit")) {
          const credit = document.createElement("p");
          credit.id = "map-osm-credit";
          credit.className = "map-credit";
          const link = document.createElement("a");
          link.href = "https://www.openstreetmap.org/copyright";
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = "© OpenStreetMap contributors";
          credit.append("地図データ：", link);
          mapFrame.insertAdjacentElement("afterend", credit);
        }
      }
      setText("map-note", mapReference.note);
      const mapLink = byId("map-external-link");
      // 座標があればピン位置そのものを開く。無ければ従来の検索URL（名称＋住所）
      mapLink.href = hasCoordinates
        ? `https://www.google.com/maps/search/?api=1&query=${mapReference.lat},${mapReference.lng}`
        : mapReference.mapUrl;
      if (LOCALE !== "en") mapLink.textContent = "Googleマップで開く";
      mapLink.classList.add("map-open-button");
      mapLink.dataset.consult = "gmaps";
      mapLink.dataset.portal = "matsuri";
      mapLink.dataset.item = festival.id;
      loadConsultScript();
      section.hidden = false;
    } catch (err) {
      console.warn("[festival-detail] mapReferenceの描画に失敗", err);
      section.remove();
    }
  }

  // クリック計測とクリップボードコピーは /assets/consult.js（全ポータル共通）が担当する
  function loadConsultScript() {
    if (document.querySelector('script[src="/assets/consult.js"]')) return;
    const script = document.createElement("script");
    script.src = "/assets/consult.js";
    script.defer = true;
    document.head.append(script);
  }

  // 「AIに相談」。質問文には、このページに載っている確認済みの事実だけを入れる
  function renderConsult(currentFestival, currentYearlyInfo, mapReference) {
    if (LOCALE === "en" || byId("consult-section")) return;
    const where = mapReference && mapReference.query ? mapReference.query : `${currentFestival.prefecture}${currentFestival.city || ""}`;
    const facts = [];
    const dates = currentYearlyInfo && Array.isArray(currentYearlyInfo.dates) ? currentYearlyInfo.dates : [];
    if (dates.length) {
      const ended = currentYearlyInfo.eventStatus === "ended";
      facts.push(`${currentYearlyInfo.year}年の${ended ? "開催実績" : "開催日"}は${formatDateList(dates)}`);
    }
    const station = currentFestival.constantInfo.access && currentFestival.constantInfo.access.nearestStation;
    if (station && !/未確認/.test(station)) facts.push(`最寄りの交通は${station}`);
    const parking = currentYearlyInfo && currentYearlyInfo.access;
    if (parking && parking.hasParking === true && parking.parkingNote) facts.push(`駐車場は${parking.parkingNote.replace(/。$/, "")}`);
    const known = facts.length ? `掲載されている情報：${facts.join("。")}。` : "";
    const prompt = `「${currentFestival.name}」（${where}）に行く予定です。${known}祭りの前後に立ち寄れる温泉・道の駅・車中泊スポットを、移動の目安とあわせて教えてください。最新の情報は公式サイトで確認したいので、根拠にした情報源も示してください。`;
    const services = [
      ["chatgpt", "ChatGPTに相談", `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`],
      ["claude", "Claudeに相談", `https://claude.ai/new?q=${encodeURIComponent(prompt)}`],
      ["gemini", "Geminiに相談", "https://gemini.google.com/app"]
    ];
    const section = document.createElement("section");
    section.className = "info-section consult-section";
    section.id = "consult-section";
    section.setAttribute("data-consult-scope", "");
    const h2 = document.createElement("h2");
    h2.textContent = "AIに相談する";
    const lead = document.createElement("p");
    lead.className = "source-meta";
    lead.textContent = "このページの確認済みの情報をもとにした質問文を、コピーしてから各サービスを開きます。";
    const list = document.createElement("ul");
    list.className = "consult-list";
    services.forEach(([key, label, href]) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = label;
      a.dataset.consult = key;
      a.dataset.portal = "matsuri";
      a.dataset.item = currentFestival.id;
      a.dataset.prompt = prompt;
      li.append(a);
      list.append(li);
    });
    const note = document.createElement("p");
    note.className = "consult-note";
    note.setAttribute("role", "status");
    note.setAttribute("aria-live", "polite");
    note.setAttribute("data-consult-note", "");
    const details = document.createElement("details");
    details.className = "consult-prompt";
    const summary = document.createElement("summary");
    summary.textContent = "送る質問文を見る";
    const text = document.createElement("p");
    text.textContent = prompt;
    details.append(summary, text);
    section.append(h2, lead, list, note, details);
    const anchor = byId("map-section") && byId("map-section").isConnected ? byId("map-section") : byId("related-festivals-section");
    if (!anchor) return;
    anchor.insertAdjacentElement(anchor.id === "map-section" ? "afterend" : "beforebegin", section);
    loadConsultScript();
  }

  function renderHighlightComment(comment) {
    const section = byId("highlight-comment-section");

    if (!comment) {
      section.remove();
      return;
    }

    setText(
      "highlight-comment-heading",
      EN?.labels?.highlightCommentHeading || "この祭りの見どころ"
    );
    setText("highlight-comment-text", comment);
    section.hidden = false;
  }

  function relocateHighlightComment() {
    const section = byId("highlight-comment-section");
    const primaryInfo = document.querySelector(".primary-info");
    if (!section || !primaryInfo || !primaryInfo.parentElement) {
      return;
    }
    // 列ラッパー内に静的配置済みなら移動しない（左右カラムの構造を壊さない）
    if (section.closest(".detail-col")) {
      return;
    }
    const nextSibling = primaryInfo.nextElementSibling;
    primaryInfo.parentElement.insertBefore(section, nextSibling);
  }

  function renderHayashiNote(note) {
    const section = byId("hayashi-section");

    if (!section) {
      return;
    }

    if (!note) {
      section.remove();
      return;
    }

    setText("hayashi-note", note);
    section.hidden = false;
  }

  function renderSchedule(schedule) {
    const section = byId("schedule-section");
    if (!section) return;

    if (!Array.isArray(schedule) || schedule.length === 0) {
      section.remove();
      return;
    }

    const container = byId("schedule-list-container");
    if (!container) {
      section.remove();
      return;
    }

    schedule.forEach((day) => {
      const dayBlock = document.createElement("div");
      dayBlock.className = "schedule-day";

      const heading = document.createElement("h3");
      heading.textContent = day.dayLabel
        ? `${formatDate(day.date)}${EN?.labels?.scheduleHeadingSeparator || "　"}${day.dayLabel}`
        : formatDate(day.date);
      dayBlock.append(heading);

      const list = document.createElement("ul");
      list.className = "schedule-list";
      (day.items || []).forEach((item) => {
        const li = document.createElement("li");
        const time = document.createElement("span");
        time.className = "schedule-time";
        time.textContent = item.time;
        const label = document.createElement("span");
        label.className = "schedule-label";
        label.textContent = item.label;
        li.append(time, label);
        list.append(li);
      });
      dayBlock.append(list);
      container.append(dayBlock);
    });

    section.hidden = false;
  }

  function buildDateFaqAnswer(yearlyInfo) {
    const year = yearlyInfo.year;
    if (ANNUAL_CORE && yearlyInfo === currentYear) {
      return `例年${ANNUAL_CORE}ごろに開催されています。${THIS_YEAR}年の日程はまだ発表されていません。`;
    }
    const dates = Array.isArray(yearlyInfo.dates) ? yearlyInfo.dates : [];
    const dateText = dates.length > 0 ? formatDateList(dates) : null;

    if (yearlyInfo.eventStatus === "off_year") {
      if (EN?.faq?.offYearAnswer) return EN.faq.offYearAnswer(year);
      return `${year}年は陰祭り（本祭なし）です。`;
    }
    if (!dateText) {
      if (EN?.faq?.dateUnannouncedAnswer) return EN.faq.dateUnannouncedAnswer(year);
      return `${year}年の日程はまだ発表されていません。`;
    }
    if (yearlyInfo.eventStatus === "ended") {
      if (EN?.faq?.endedAnswer) return EN.faq.endedAnswer(dateText);
      return `${dateText}に開催されました。`;
    }
    if (yearlyInfo.eventStatus === "cancelled") {
      if (EN?.faq?.cancelledAnswer) return EN.faq.cancelledAnswer(dateText);
      return `${dateText}に開催予定でしたが、中止となりました。`;
    }
    if (yearlyInfo.eventStatus === "postponed") {
      if (EN?.faq?.postponedAnswer) return EN.faq.postponedAnswer(dateText);
      return `${dateText}に開催予定でしたが、延期となりました。新しい日程は公式情報をご確認ください。`;
    }
    if (yearlyInfo.eventStatus === "confirmed") {
      if (EN?.faq?.confirmedAnswer) return EN.faq.confirmedAnswer(dateText);
      return `${dateText}に開催されます。`;
    }
    if (EN?.faq?.scheduledAnswer) return EN.faq.scheduledAnswer(dateText);
    return `${dateText}に開催予定です。公式の詳細発表をお待ちください。`;
  }

  function buildParkingFaqAnswer(yearlyInfo) {
    const year = yearlyInfo.year;
    const access = yearlyInfo.access || {};
    let answer;
    if (access.hasParking === true) {
      answer = EN?.faq?.parkingYesAnswer
        ? EN.faq.parkingYesAnswer(year)
        : `${year}年は駐車場があります。`;
    } else if (access.hasParking === false) {
      answer = EN?.faq?.parkingNoAnswer
        ? EN.faq.parkingNoAnswer(year)
        : `${year}年は駐車場はありません。`;
    } else {
      answer = EN?.faq?.parkingUnknownAnswer
        ? EN.faq.parkingUnknownAnswer(year)
        : `${year}年の駐車場情報は未確認です。`;
    }
    const parkingNote = LOCALE === "en" ? festivalParkingNote : access.parkingNote;
    if (!parkingNote) return answer;
    return LOCALE === "en" ? `${answer} ${parkingNote}` : `${answer}${parkingNote}`;
  }

  function buildFaqItems(currentFestival, yearlyInfo) {
    const station = currentFestival.constantInfo.access.nearestStation;
    return [
      {
        question: EN?.faq?.dateQuestion
          ? EN.faq.dateQuestion(festivalName, yearlyInfo.year)
          : ANNUAL_CORE && yearlyInfo === currentYear
            ? `${currentFestival.name}はいつ開催されますか？`
            : `${currentFestival.name}は${yearlyInfo.year}年いつ開催されますか？`,
        answer: buildDateFaqAnswer(yearlyInfo)
      },
      {
        question: EN?.faq?.parkingQuestion
          ? EN.faq.parkingQuestion(festivalName)
          : `${currentFestival.name}に駐車場はありますか？`,
        answer: buildParkingFaqAnswer(yearlyInfo)
      },
      {
        question: EN?.faq?.stationQuestion
          ? EN.faq.stationQuestion(festivalName)
          : `${currentFestival.name}の最寄り駅はどこですか？`,
        answer: station
          ? (EN?.faq?.stationAnswer
              ? EN.faq.stationAnswer(festivalNearestStation)
              : `最寄り駅・アクセス拠点は${station}です。`)
          : (EN?.labels?.nearestStationUnknown || "最寄り駅・アクセス拠点は未確認です。")
      }
    ];
  }

  function renderFaq(currentFestival, yearlyInfo) {
    const section = byId("faq-section");
    if (!section) return;
    const container = byId("faq-list");
    if (!container) return;

    buildFaqItems(currentFestival, yearlyInfo).forEach((item) => {
      const block = document.createElement("div");
      block.className = "faq-item";
      const question = document.createElement("h3");
      question.textContent = item.question;
      const answer = document.createElement("p");
      answer.textContent = item.answer;
      block.append(question, answer);
      container.append(block);
    });
  }

  function appendAlternateLink(container, className, href, text) {
    let list = container.querySelector("ul.alternate-links");
    if (!list) {
      list = document.createElement("ul");
      list.className = "alternate-links";
      container.append(list);
    }
    const li = document.createElement("li");
    li.className = className;
    const a = document.createElement("a");
    a.href = href;
    a.textContent = text;
    li.append(a);
    list.append(li);
  }

  function renderMonthHubLink(currentFestival, yearlyInfo) {
    if (LOCALE === "en") return;
    const MONTH_HUB_SLUGS = { 7: "july", 8: "august", 9: "september" };
    const MONTH_HUB_LABELS = { 7: "7月", 8: "8月", 9: "9月" };
    const dates = Array.isArray(yearlyInfo.dates) ? yearlyInfo.dates : [];
    if (dates.length === 0) return;
    const month = Number(dates[0].slice(5, 7));
    const slug = MONTH_HUB_SLUGS[month];
    if (!slug) return;

    const container = byId("alternate-links-list");
    const section = byId("alternate-links-section");
    if (!container || !section) return;

    appendAlternateLink(container, "month-hub-link", `../../months/${slug}/`, `${MONTH_HUB_LABELS[month]}の祭り`);
    section.hidden = false;
  }

  // 神輿の見どころ欄。constantInfo.mikoshiHighlightがある祭りだけ表示する（任意項目）。
  // 時刻は年度付きのものだけを、表示中の年度と一致する場合に限って出す。
  function renderMikoshiHighlight(currentFestival, yearlyInfo) {
    if (LOCALE === "en") return;
    const highlight = currentFestival.constantInfo && currentFestival.constantInfo.mikoshiHighlight;
    if (!highlight || !highlight.summary) return;

    const anchor = document.getElementById("features-heading");
    const anchorSection = anchor && anchor.closest("section");
    if (!anchorSection) return;

    const section = document.createElement("section");
    section.className = "info-section";
    section.id = "mikoshi-highlight-section";
    section.setAttribute("aria-labelledby", "mikoshi-highlight-heading");

    const heading = document.createElement("h2");
    heading.id = "mikoshi-highlight-heading";
    heading.textContent = "神輿の見どころ";
    const summary = document.createElement("p");
    summary.textContent = highlight.summary;
    section.append(heading, summary);

    if (highlight.viewingSpot) {
      const item = document.createElement("div");
      item.className = "detail-item";
      const term = document.createElement("span");
      term.className = "detail-term";
      term.textContent = "見やすい場所";
      const value = document.createElement("span");
      value.className = "detail-value";
      value.textContent = highlight.viewingSpot;
      item.append(term, value);
      const list = document.createElement("div");
      list.className = "detail-list";
      list.append(item);
      section.append(list);
    }

    const timings = (highlight.timings || []).filter((t) => t.year === yearlyInfo.year);
    if (timings.length > 0) {
      const sub = document.createElement("h3");
      sub.textContent = `${yearlyInfo.year}年の神輿の動き（公式発表）`;
      const list = document.createElement("ul");
      timings.forEach((t) => {
        const li = document.createElement("li");
        li.textContent = `${formatDate(t.date)}${t.time ? ` ${t.time}` : ""}　${t.label}`;
        list.append(li);
      });
      section.append(sub, list);
    }

    const note = document.createElement("p");
    note.className = "detail-note";
    note.append("出典：");
    (highlight.sources || []).forEach((url, index) => {
      if (index > 0) note.append("、");
      const a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = new URL(url).hostname;
      note.append(a);
    });
    note.append(`（確認日：${highlight.confirmedOn}）`);
    const more = document.createElement("p");
    const moreLink = document.createElement("a");
    moreLink.href = "../../features/mikoshi/";
    moreLink.textContent = "神輿のある祭りを探す →";
    more.append(moreLink);
    section.append(note, more);

    anchorSection.insertAdjacentElement("afterend", section);
  }

  function renderFeatureHubLink(currentFestival) {
    if (LOCALE === "en") return;
    const features = (currentFestival.constantInfo && currentFestival.constantInfo.features) || {};
    if (features.hasMikoshi !== true) return;

    const container = byId("alternate-links-list");
    const section = byId("alternate-links-section");
    if (!container || !section) return;

    appendAlternateLink(container, "feature-hub-link", "../../features/mikoshi/", "神輿のある祭りを探す");
    section.hidden = false;
  }

  async function renderPrefectureHubLink(currentFestival) {
    if (LOCALE === "en") return;
    const areaTag = currentFestival.areaTag;
    if (!areaTag) return;
    const hubSlugs = new Set(await loadPrefectureHubSlugs());
    if (!hubSlugs.has(areaTag)) return;

    const prefectureLabel = currentFestival.prefecture || "";
    const container = byId("alternate-links-list");
    const section = byId("alternate-links-section");
    if (!container || !section) return;

    appendAlternateLink(container, "prefecture-hub-link", `../../prefectures/${areaTag}/`, `${prefectureLabel}の祭り`);
    section.hidden = false;
  }

  function buildLodgingUrl(currentFestival) {
    const config = typeof LODGING_CTA_CONFIG !== "undefined"
      ? LODGING_CTA_CONFIG
      : { mode: "plain", affiliateUrls: {} };

    const affiliateUrl = config.affiliateUrls && config.affiliateUrls[currentFestival.id];
    if (config.mode === "affiliate" && affiliateUrl) {
      return { url: affiliateUrl, linkType: "affiliate" };
    }

    const query = encodeURIComponent(`${currentFestival.prefecture}${currentFestival.city}`);
    const url = `https://kw.travel.rakuten.co.jp/keyword/Search.do?charset=utf-8&f_max=30&l-id=topC_search_keyword&f_query=${query}`;
    return { url, linkType: "plain" };
  }

  // 開催までの日数をバケット化する（GA4のカーディナリティ抑制）
  function getDaysUntilBucket(yearlyInfo) {
    const dates = yearlyInfo && Array.isArray(yearlyInfo.dates) ? yearlyInfo.dates : [];
    if (dates.length === 0) return "unknown";
    const todayJst = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
    const first = dates[0];
    const last = dates[dates.length - 1];
    if (todayJst > last) return "ended";
    if (todayJst >= first) return "ongoing";
    const days = Math.round((new Date(`${first}T00:00:00Z`) - new Date(`${todayJst}T00:00:00Z`)) / 86400000);
    if (days <= 7) return "0-7";
    if (days <= 30) return "8-30";
    if (days <= 90) return "31-90";
    return "91+";
  }

  // 運営者の制作物（SHISHI 01・Creema）のカード。獅子舞が実際に行われる祭りのページだけに出す。
  // 対象はスラッグの一覧で管理する（祭りデータの形は変えない）。追加・削除はこの一覧を編集する。
  const SHISHI_CTA = {
    slugs: [
      "akkeshi-natsu-matsuri",
      "asakura-hashigo-jishi",
      "hanazono-no-sasara",
      "hanno-matsuri",
      "ikiiki-yashiro-mura-matsuri",
      "inazume-jinja-aki-reitaisai",
      "koromo-matsuri",
      "oyamazumi-ubusuna-taisai",
      "takamatsu-usa-hachimangu-aki-reitaisai",
      "takayama-sanno-matsuri",
      "tsu-matsuri"
    ],
    url: "https://www.creema.jp/item/21631647/detail",
    // 海外の方向けの従リンク（Etsy）。日本語ページではCreemaが主
    etsyUrl: "https://www.etsy.com/listing/4641470206",
    // この日（日本時間）まで「お正月に間に合う」表記。翌日から「年明けのお届け」に自動で切り替わる
    newYearDeadline: "2026-12-20"
  };

  // Creemaの下に並べる、海外向けEtsyへの小さな従リンク（カード・帯は<a>なので入れ子にせず兄弟要素にする）
  function renderShishiEtsyLine(afterEl, commonParams) {
    const line = document.createElement("p");
    line.className = "shishi-etsy-line";
    const link = document.createElement("a");
    link.href = SHISHI_CTA.etsyUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "海外の方はEtsyで見る（英語） ↗";
    link.addEventListener("click", () => {
      sendGaEvent("shishi_cta_click", { ...commonParams, shop: "etsy", link_url: SHISHI_CTA.etsyUrl });
    });
    line.append(link);
    afterEl.insertAdjacentElement("afterend", line);
  }

  function renderShishiCta(currentFestival) {
    if (LOCALE === "en") return;
    if (!SHISHI_CTA.slugs.includes(currentFestival.id)) return;
    const anchor = byId("related-festivals-section")
      || document.querySelector('[data-accordion-section="lodging"]');
    if (!anchor || document.querySelector(".shishi-card")) return;

    const todayJst = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
    const beforeDeadline = todayJst <= SHISHI_CTA.newYearDeadline;
    const deadlineText = beforeDeadline
      ? "12月20日までのご注文は、お正月に間に合うよう発送します。"
      : "ご注文は年明けのお届けになります。";
    const commonParams = {
      product: "shishi01",
      placement: "card",
      festival_slug: currentFestival.id,
      festival_name: festivalName,
      prefecture: currentFestival.prefecture || "",
      deadline_status: beforeDeadline ? "before" : "after",
      transport_type: "beacon"
    };

    const card = document.createElement("a");
    card.className = "shishi-card";
    card.href = SHISHI_CTA.url;
    card.target = "_blank";
    card.rel = "noopener noreferrer";
    card.setAttribute("aria-label", "獅子頭の置物 SHISHI 01をCreemaで見る（外部サイト・運営者の制作物）");

    const img = document.createElement("img");
    img.src = `${sharedBasePath}/brand/shishi01.jpg`;
    img.alt = "";
    img.width = 84;
    img.height = 84;
    img.loading = "lazy";

    const body = document.createElement("div");
    body.className = "shishi-card-body";
    const parts = [
      ["p", "shishi-card-label", "運営者の制作物｜獅子舞の祭りがお好きな方へ"],
      ["p", "shishi-card-title", "獅子頭の置物 SHISHI 01"],
      ["p", "shishi-card-desc", "3Dプリントの獅子頭と専用収納箱。正月飾り・縁起物に。¥6,800（受注生産）"],
      ["p", "shishi-card-deadline", deadlineText]
    ];
    parts.forEach(([tag, cls, text]) => {
      const el = document.createElement(tag);
      el.className = cls;
      el.textContent = text;
      body.append(el);
    });
    const action = document.createElement("span");
    action.className = "shishi-card-button";
    action.textContent = "Creemaで見る ↗";
    const ext = document.createElement("span");
    ext.className = "shishi-card-ext";
    ext.textContent = "外部サイト";
    body.append(action, ext);

    card.append(img, body);
    card.addEventListener("click", () => {
      sendGaEvent("shishi_cta_click", { ...commonParams, link_url: SHISHI_CTA.url });
    });
    anchor.insertAdjacentElement(anchor.id === "related-festivals-section" ? "afterend" : "beforebegin", card);
    renderShishiEtsyLine(card, commonParams);

    // 実際に見えたら1回だけ送る
    if (typeof IntersectionObserver === "function") {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          sendGaEvent("shishi_cta_view", commonParams);
        }
      }, { threshold: 0.5 });
      observer.observe(card);
    }
  }

  // 獅子系以外の祭りページ用の薄い帯。山車または神輿のある祭りに、データのフラグで自動判定して出す。
  // 獅子系（SHISHI_CTA.slugs）は大きなカードが出るため重複させない。英語ページには出さない。
  function renderShishiStrip(currentFestival) {
    if (LOCALE === "en") return;
    if (SHISHI_CTA.slugs.includes(currentFestival.id)) return;
    const flags = (currentFestival.constantInfo && currentFestival.constantInfo.features) || {};
    if (flags.hasDashi !== true && flags.hasMikoshi !== true) return;
    const anchor = byId("alternate-links-section");
    const after = document.querySelector('[data-accordion-section="sources"]');
    if (!anchor && !after) return;
    if (document.querySelector(".shishi-strip")) return;

    const commonParams = {
      product: "shishi01",
      placement: "strip",
      festival_slug: currentFestival.id,
      festival_name: festivalName,
      prefecture: currentFestival.prefecture || "",
      transport_type: "beacon"
    };

    const strip = document.createElement("a");
    strip.className = "shishi-strip";
    strip.href = SHISHI_CTA.url;
    strip.target = "_blank";
    strip.rel = "noopener noreferrer";
    strip.setAttribute("aria-label", "獅子頭の置物 SHISHI 01をCreemaで見る（外部サイト・運営者の制作物）");

    const img = document.createElement("img");
    img.src = `${sharedBasePath}/brand/shishi01.jpg`;
    img.alt = "";
    img.width = 56;
    img.height = 56;
    img.loading = "lazy";

    const body = document.createElement("div");
    body.className = "shishi-strip-body";
    [
      ["shishi-strip-label", "運営者の制作物"],
      ["shishi-strip-title", "獅子頭の置物 SHISHI 01"],
      ["shishi-strip-sub", "¥6,800｜Creema（外部サイト）"]
    ].forEach(([cls, text]) => {
      const el = document.createElement("p");
      el.className = cls;
      el.textContent = text;
      body.append(el);
    });
    const go = document.createElement("span");
    go.className = "shishi-strip-go";
    go.textContent = "見る ↗";

    strip.append(img, body, go);
    strip.addEventListener("click", () => {
      sendGaEvent("shishi_cta_click", { ...commonParams, link_url: SHISHI_CTA.url });
    });
    if (anchor) anchor.insertAdjacentElement("beforebegin", strip);
    else after.insertAdjacentElement("afterend", strip);
    renderShishiEtsyLine(strip, commonParams);

    if (typeof IntersectionObserver === "function") {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          sendGaEvent("shishi_cta_view", commonParams);
        }
      }, { threshold: 0.5 });
      observer.observe(strip);
    }
  }

  function renderLodgingCta(currentFestival) {
    const section = byId("lodging-section");
    if (!section) return;

    const link = byId("lodging-link");
    if (!link) return;

    const { url, linkType } = buildLodgingUrl(currentFestival);
    const isAffiliate = linkType === "affiliate";
    const daysBucket = getDaysUntilBucket(currentYear);
    // 日付指定の検索URL（チェックイン日付き）か、エリア検索かの区別
    const linkDestination = /[?&](f_nen1|f_hi1|checkin)=/.test(decodeURIComponent(url)) ? "dated" : "area";
    const commonParams = {
      festival_slug: currentFestival.id,
      festival_name: festivalName,
      prefecture: currentFestival.prefecture || "",
      days_until_event: daysBucket,
      program: "rakuten",
      transport_type: "beacon"
    };

    link.href = url;
    link.rel = isAffiliate ? "sponsored noopener noreferrer" : "noopener noreferrer";
    link.textContent = LOCALE === "en" ? "Search hotels on Rakuten Travel →" : "楽天トラベルで周辺の宿を探す →";

    if (isAffiliate && !section.querySelector(".ad-disclosure")) {
      const note = document.createElement("p");
      note.className = "ad-disclosure";
      note.textContent = LOCALE === "en"
        ? "PR: This link is an affiliate link to Rakuten Travel."
        : "【PR】このリンクは楽天トラベルのアフィリエイトリンクです。";
      link.parentElement.insertAdjacentElement("afterend", note);
    }

    link.addEventListener("click", () => {
      sendGaEvent("lodging_cta_click", {
        ...commonParams,
        link_url: url,
        link_type: linkType,
        link_destination: linkDestination
      });
    });

    section.hidden = false;

    // 宿泊セクションが実際に見えたら1回だけ送る（アコーディオンが閉じている間は発火しない）
    if (typeof IntersectionObserver === "function") {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          sendGaEvent("lodging_section_view", commonParams);
        }
      }, { threshold: 0.5 });
      observer.observe(section);
    }
  }

  async function loadRelatedFestival(slug) {
    try {
      const response = await fetch(`../${slug}/data.js`);
      if (!response.ok) return null;
      const source = await response.text();
      const factory = new Function(`${source}\nreturn FESTIVAL;`);
      const relatedFestival = factory();
      return {
        festival: relatedFestival,
        yearlyInfo: relatedFestival.yearlyInfo[0]
      };
    } catch (err) {
      console.warn(`[festival-detail] 関連祭りの読み込みに失敗: ${slug}`, err);
      return null;
    }
  }

  function getEventMonth(yearlyInfo) {
    const dates = yearlyInfo && Array.isArray(yearlyInfo.dates) ? yearlyInfo.dates : [];
    const match = dates[0] && dates[0].match(/^\d{4}-(\d{2})-/);
    return match ? Number(match[1]) : null;
  }

  function selectRelatedFestivals(items, currentFestival, currentYearlyInfo) {
    const candidates = items.filter((item) => {
      return item && item.festival.id !== currentFestival.id;
    });
    const sameArea = candidates.filter((item) => {
      return item.festival.areaTag === currentFestival.areaTag;
    });
    if (sameArea.length > 0) {
      return {
        items: sameArea.slice(0, 3),
        reason: { type: "area", label: `${currentFestival.prefecture}の祭り` }
      };
    }

    const currentMonth = getEventMonth(currentYearlyInfo);
    if (!currentMonth) return { items: [], reason: null };
    const sameMonth = candidates.filter((item) => getEventMonth(item.yearlyInfo) === currentMonth);
    return {
      items: sameMonth.slice(0, 3),
      reason: { type: "month", label: `${currentMonth}月開催の祭り` }
    };
  }

  function formatStartDate(dates) {
    if (!dates || dates.length === 0) return "日程未確認";
    return dates.length > 1 ? `${formatDate(dates[0])}〜` : formatDate(dates[0]);
  }

  const RELATED_FESTIVAL_ICON_PRIORITY = [
    ["mikoshi", "hasMikoshi"],
    ["dashi", "hasDashi"],
    ["odori", "hasDanceOnDashi"],
    ["hikimawashi", "hasParade"]
  ];

  function applyRelatedFestivalBackground(link, item) {
    const backgroundImage = item.festival.constantInfo && item.festival.constantInfo.backgroundImage;
    if (backgroundImage && backgroundImage.contentId) {
      link.classList.add("has-bg-photo");
      link.style.backgroundImage = `url("https://i.ytimg.com/vi/${backgroundImage.contentId}/${backgroundImage.thumbnailVariant || "hqdefault"}.jpg")`;
      return;
    }

    const features = item.festival.constantInfo && item.festival.constantInfo.features;
    const matched = features && RELATED_FESTIVAL_ICON_PRIORITY.find(([, key]) => features[key] === true);
    if (matched) {
      link.classList.add("has-bg-icon");
      link.style.setProperty(
        "--related-festival-icon-url",
        `url("https://vigorlab.net/matsuri/shared/icons/section-feature-${matched[0]}.png")`
      );
    }
  }

  async function renderRelatedFestivals(currentFestival, currentYearlyInfo) {
    const section = byId("related-festivals-section");
    const list = byId("related-festivals-list");
    if (LOCALE === "en") return;
    if (!section || !list || typeof FESTIVAL_SLUGS === "undefined") return;

    const loaded = await Promise.all(FESTIVAL_SLUGS.map(loadRelatedFestival));
    const { items: relatedItems, reason } = selectRelatedFestivals(loaded, currentFestival, currentYearlyInfo);
    if (relatedItems.length === 0) return;

    relatedItems.forEach((item) => {
      const link = document.createElement("a");
      link.className = "feature-badge related-festival-link";
      link.href = `../${item.festival.id}/`;

      applyRelatedFestivalBackground(link, item);

      const text = document.createElement("span");
      text.className = "feature-badge-text";

      const reasonLabel = document.createElement("strong");
      reasonLabel.textContent = reason.label;

      const name = document.createElement("span");
      name.textContent = item.festival.name;

      const dateLabel = document.createElement("span");
      dateLabel.className = "related-festival-date";
      const dates = Array.isArray(item.yearlyInfo.dates) ? item.yearlyInfo.dates : [];
      dateLabel.textContent = formatStartDate(dates);

      text.append(reasonLabel, name, dateLabel);
      link.append(text);
      list.append(link);
    });
    section.hidden = false;

    if (reason.type === "area" && currentFestival.areaTag) {
      const hubSlugs = new Set(await loadPrefectureHubSlugs());
      if (hubSlugs.has(currentFestival.areaTag)) {
        const heading = byId("related-festivals-heading");
        if (heading) {
          const seeAll = document.createElement("a");
          seeAll.className = "related-festivals-see-all";
          seeAll.href = `../../prefectures/${currentFestival.areaTag}/`;
          seeAll.textContent = "すべて見る →";
          heading.append(seeAll);
        }
      }
    }
  }

  function renderEventStatusDateText() {
    const text = eventStatusDateText[effectiveEventStatus] || eventStatusDateText.unconfirmed;
    const noteEl = byId("event-status-note");

    setText("dates-heading", text.heading(currentYear.year));

    if (!text.note) {
      noteEl.hidden = true;
      return;
    }

    noteEl.textContent = text.note;
    noteEl.hidden = false;
  }

  const isPrerendered = document.body.hasAttribute("data-static-content");

  fixBackLinkHref();
  renderBreadcrumb(festival);
  setText("festival-name", festivalName);
  setText(
    "festival-prefecture",
    LOCALE === "en"
      ? `${festivalCity}, ${festivalPrefecture}`
      : `${festival.prefecture}${festival.city || ""}`
  );
  renderExperienceTag(festival.id);
  renderEventStatusDateText();
  setText(
    "festival-dates",
    ANNUAL_CORE ? `例年${ANNUAL_CORE}ごろ（${THIS_YEAR}年の日程は未発表）` : formatDateList(currentYear.dates)
  );
  setText(
    "event-status",
    eventStatusLabels[effectiveEventStatus] || EN?.availability?.unknown || "未確認"
  );
  byId("event-status").className = `status-badge status-${effectiveEventStatus || "unknown"}`;
  if (effectiveEventStatus === "confirmed") {
    const checkmark = document.createElement("span");
    checkmark.className = "status-badge-check";
    checkmark.setAttribute("aria-hidden", "true");
    checkmark.textContent = "✓";
    byId("event-status").prepend(checkmark);
  }

  if (!isPrerendered) {
    const primaryInfoLocation = document.createElement("p");
    primaryInfoLocation.className = "primary-info-location";
    const locationPin = document.createElement("span");
    locationPin.className = "primary-info-location-icon";
    locationPin.setAttribute("aria-hidden", "true");
    const locationText = document.createElement("span");
    locationText.textContent =
      LOCALE === "en"
        ? `${festivalCity}, ${festivalPrefecture}`
        : `${festival.prefecture}${festival.city || ""}`;
    primaryInfoLocation.append(locationPin, locationText);
    byId("dates-heading").insertAdjacentElement("beforebegin", primaryInfoLocation);
  }
  renderHayashiNote(festivalHayashiNote);
  renderSchedule(festivalSchedule);

  const featureGrid = byId("feature-grid");
  featureGrid.classList.add("feature-grid-color");
  if (!isPrerendered) {
    FEATURE_DEFS.forEach((def) => {
      const label = EN?.featureLabels?.[def.key] || def.ja;
      const badge = createColorFeatureBadge(label, def.value, def.key);
      if (badge) featureGrid.append(badge);
    });

    const highlightTimeRow = createHighlightTimeRow(features.highlightTime);
    featureGrid.insertAdjacentElement("afterend", highlightTimeRow);

    const accessList = byId("access-list");
    accessList.append(
      createDetailItem(EN?.labels?.venue || "開催地", festivalCity),
      createDetailItem(EN?.labels?.nearestStation || "最寄駅", festivalNearestStation),
      createDetailItem(
        EN?.labels?.parking || "駐車場",
        parkingLabel(currentYear.access.hasParking),
        festivalParkingNote
      )
    );
  }

  renderHighlightComment(festivalHighlightComment);
  relocateHighlightComment();
  renderAtmosphereMedia(festival.constantInfo.atmosphereMedia);
  applyHeroHeader(festival.constantInfo.backgroundImage);
  renderHeroFeatureTags(FEATURE_DEFS, features.highlightTime);
  renderMapReference(festivalMapReference, festivalName);
  renderConsult(festival, currentYear, festivalMapReference);
  renderRelatedFestivals(festival, currentYear);
  renderFaq(festival, currentYear);
  renderMikoshiHighlight(festival, currentYear);
  renderFeatureHubLink(festival);
  renderMonthHubLink(festival, currentYear);
  renderPrefectureHubLink(festival);
  renderLodgingCta(festival);
  renderShishiCta(festival);
  renderShishiStrip(festival);

  // 静的に書き出した出典がある場合も、常に最新のdata.jsの内容へ差し替える（二重表示しない）
  byId("constant-sources").replaceChildren(
    createSourceBlock(
      EN?.labels?.constantSourceTitle || "恒常情報",
      festival.constantInfo.confirmation,
      "constant"
    )
  );
  byId("yearly-sources").replaceChildren(
    createSourceBlock(
      EN?.labels?.yearlySourceTitle
        ? EN.labels.yearlySourceTitle(currentYear.year)
        : `${currentYear.year}年情報`,
      currentYear.confirmation,
      `yearly_${currentYear.year}`
    )
  );

  const schemaEventStatus = {
    confirmed: "https://schema.org/EventScheduled",
    scheduled_pending_official: "https://schema.org/EventScheduled",
    off_year: "https://schema.org/EventScheduled",
    unconfirmed: "https://schema.org/EventScheduled",
    postponed: "https://schema.org/EventPostponed",
    cancelled: "https://schema.org/EventCancelled",
    ended: "https://schema.org/EventScheduled"
  };

  const SEARCH_LINK_ICONS = {
    youtube:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="1.6"/><polygon points="10,8.5 10,15.5 16,12"/></svg>',
    instagram:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6"/><circle cx="12" cy="12" r="5"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/></svg>',
    image:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="2" y="3" width="20" height="18" rx="3"/><circle cx="8.5" cy="9.5" r="1.7" fill="currentColor" stroke="none"/><path d="M3 16.5l5.5-5.5c0.7-0.7 1.8-0.7 2.5 0L15 15l2-2c0.7-0.7 1.8-0.7 2.5 0L21 15"/></svg>'
  };

  function normalizeForHashtag(text) {
    return text
      .replace(/[\s　]/g, "")
      .replace(/[()（）]/g, "")
      .replace(/[・･]/g, "")
      .replace(/[「」『』]/g, "")
      .replace(/[!！?？]/g, "");
  }

  function buildSearchLinkServices(festival) {
    const query = festival.constantInfo.searchQuery || festival.name;
    const hashtag = normalizeForHashtag(query);

    return [
      {
        key: "youtube",
        label: "YouTube",
        url: `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
      },
      {
        key: "instagram",
        label: "Instagram",
        url: `https://www.instagram.com/explore/tags/${encodeURIComponent(hashtag)}/`
      },
      {
        key: "image",
        label: EN?.labels?.imageSearch || (LOCALE === "en" ? "Photos" : "画像"),
        url: `https://www.google.com/search?q=${encodeURIComponent(query)}&tbm=isch`
      }
    ];
  }

  function renderSearchLinks(festival) {
    const anchor = document.querySelector('[data-accordion-section="lodging"], [data-accordion-section="hayashi"]');
    const pageShell = document.querySelector(".page-shell");
    if (!pageShell) return;

    const section = document.createElement("section");
    section.className = "info-section search-links-section";
    section.setAttribute("aria-labelledby", "search-links-heading");

    const hasAtmosphereMedia =
      Array.isArray(festival.constantInfo.atmosphereMedia) &&
      festival.constantInfo.atmosphereMedia.length > 0;
    const query = festival.constantInfo.searchQuery || festival.name;

    const heading = document.createElement("h2");
    heading.id = "search-links-heading";
    heading.className = "sr-only";
    heading.textContent = hasAtmosphereMedia
      ? (EN?.labels?.atmosphereHeadingWith || "もっと雰囲気を感じる")
      : (EN?.labels?.atmosphereHeadingWithout || "雰囲気を感じる");

    const row = document.createElement("div");
    row.className = "search-link-row";

    buildSearchLinkServices(festival).forEach((service) => {
      const link = document.createElement("a");
      link.className = `search-link-button search-link-${service.key}`;
      link.href = service.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.addEventListener("click", () => {
        if (service.key === "youtube") {
          sendGaEvent("atmosphere_youtube_click", {
            festival_slug: festival.id,
            festival_name: festivalName,
            content_id: "",
            link_url: link.href
          });
        } else if (service.key === "instagram") {
          sendGaEvent("atmosphere_instagram_click", {
            festival_slug: festival.id,
            festival_name: festivalName,
            search_query: query,
            link_url: link.href
          });
        } else if (service.key === "image") {
          sendGaEvent("atmosphere_image_click", {
            festival_slug: festival.id,
            festival_name: festivalName,
            search_query: query,
            link_url: link.href
          });
        }
      });

      const icon = document.createElement("span");
      icon.className = "search-link-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = SEARCH_LINK_ICONS[service.key];

      const label = document.createElement("span");
      label.className = "search-link-label";
      label.textContent = service.label;

      link.append(icon, label);
      row.append(link);
    });

    const disclaimer = document.createElement("p");
    disclaimer.className = "search-link-disclaimer";
    disclaimer.textContent = EN?.labels?.externalSearchDisclaimer || "外部サイトの検索結果が開きます";

    section.append(heading, row, disclaimer);

    const details = document.createElement("details");
    details.className = "accordion-section search-links-accordion";
    const summary = document.createElement("summary");
    summary.textContent = heading.textContent;
    details.append(summary, section);

    if (anchor && anchor.parentElement) {
      anchor.parentElement.insertBefore(details, anchor);
    } else {
      pageShell.append(details);
    }
  }

  function buildEventLocation(festival) {
    const mapReference = festival.constantInfo.mapReference;
    const address = LOCALE === "en"
      ? `${festivalCity}, ${festivalPrefecture}`
      : `${festival.prefecture}${festival.city}`;

    if (mapReference) {
      const location = {
        "@type": "Place",
        name: festivalMapReference?.label || mapReference.label,
        address
      };
      if (typeof mapReference.lat === "number" && typeof mapReference.lng === "number") {
        location.geo = {
          "@type": "GeoCoordinates",
          latitude: mapReference.lat,
          longitude: mapReference.lng
        };
      }
      return location;
    }

    return {
      "@type": "Place",
      name: festivalCity,
      address
    };
  }

  function buildEventDescription(festival) {
    const highlight = festivalHighlightComment;
    const baseDescription = highlight ||
      (EN?.jsonLd?.fallbackDescription
        ? EN.jsonLd.fallbackDescription(
            festivalPrefecture,
            festivalCity,
            festivalName,
            festival.constantInfo.schedulePattern
          )
        : `${festival.prefecture}${festival.city}で開催される${festival.name}。${festival.constantInfo.schedulePattern}`);
    if (currentYear.eventStatus === "off_year") {
      if (EN?.jsonLd?.offYearDescription) {
        return EN.jsonLd.offYearDescription(baseDescription, currentYear.year);
      }
      return `${baseDescription} ${currentYear.year}年は陰祭年で、本祭りは隔年開催です。`;
    }
    return baseDescription;
  }

  function normalizeTimeToIso(time) {
    const match = typeof time === "string" && time.match(/^(\d{1,2}):([0-5]\d)$/);
    if (!match) return null;
    const hour = Number(match[1]);
    if (hour > 23) return null;
    return `${String(hour).padStart(2, "0")}:${match[2]}:00`;
  }

  function getLatestConfirmedDate(currentFestival, yearlyInfo) {
    const dates = [
      currentFestival.constantInfo.confirmation?.confirmedDate,
      yearlyInfo.confirmation?.confirmedDate
    ].filter((date) => typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date));
    dates.sort();
    return dates[dates.length - 1] || null;
  }

  function buildEventJsonLd(festival, yearlyInfo) {
    const dates = Array.isArray(yearlyInfo.dates) ? yearlyInfo.dates : [];
    if (dates.length === 0) {
      return null;
    }

    const canonical = document.querySelector('link[rel="canonical"]');
    const url = canonical ? canonical.href : undefined;

    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "Event",
      name: festivalName,
      startDate: dates[0],
      endDate: dates[dates.length - 1],
      eventStatus: schemaEventStatus[yearlyInfo.eventStatus] || "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: buildEventLocation(festival),
      description: buildEventDescription(festival)
    };

    if (LOCALE === "en") {
      jsonLd.inLanguage = "en";
    }

    if (url) {
      jsonLd.url = url;
    }

    const backgroundImage = festival.constantInfo.backgroundImage;
    if (backgroundImage?.type === "youtube" && backgroundImage.contentId) {
      jsonLd.image = `https://i.ytimg.com/vi/${backgroundImage.contentId}/${backgroundImage.thumbnailVariant || "hqdefault"}.jpg`;
    }

    const dateModified = getLatestConfirmedDate(festival, yearlyInfo);
    if (dateModified) {
      jsonLd.dateModified = dateModified;
    }

    const schedule = LOCALE === "en" ? festivalSchedule : yearlyInfo.schedule;
    if (Array.isArray(schedule) && schedule.length > 0) {
      const subEvents = [];
      schedule.forEach((day) => {
        (day.items || []).forEach((item) => {
          const isoTime = normalizeTimeToIso(item.time);
          if (!isoTime) return;
          subEvents.push({
            "@type": "Event",
            name: item.label,
            startDate: `${day.date}T${isoTime}+09:00`,
            location: jsonLd.location
          });
        });
      });
      if (subEvents.length > 0) {
        jsonLd.subEvent = subEvents;
      }
    }

    return jsonLd;
  }

  function injectEventJsonLd(festival, yearlyInfo) {
    // 例年表示では確認済みの日付がないため、Event構造化データは出さない
    if (ANNUAL_CORE) return;
    try {
      const jsonLd = buildEventJsonLd(festival, yearlyInfo);
      if (!jsonLd) return;

      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    } catch (err) {
      console.warn("[festival-detail] schema.org/Event JSON-LDの生成に失敗", err);
    }
  }

  function injectFaqJsonLd(currentFestival, yearlyInfo) {
    try {
      const faqItems = buildFaqItems(currentFestival, yearlyInfo);
      const jsonLd = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqItems.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer
          }
        }))
      };

      if (LOCALE === "en") {
        jsonLd.inLanguage = "en";
      }

      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    } catch (err) {
      console.warn("[festival-detail] FAQPage JSON-LDの生成に失敗", err);
    }
  }

  if (!isPrerendered) {
    injectEventJsonLd(festival, currentYear);
  }
  injectFaqJsonLd(festival, currentYear);
  renderSearchLinks(festival);
  setupAccordionDefaultOpen();
})();
