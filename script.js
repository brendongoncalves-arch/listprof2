     (() => {
      "use strict";

      const authorizedCommunityParent = {
        origin: "https://www.policiarcc.com",
        pathname: "/t35035-prof-lista-de-membros"
      };
      const communityContextMessageType = "prof-community-context";
      const communityLinks = document.getElementById("communityLinks");
      const isAuthorizedCommunityUrl = value => {
        try {
          const url = new URL(value);
          const pathname = url.pathname.replace(/\/+$/, "");
          return url.origin === authorizedCommunityParent.origin && pathname === authorizedCommunityParent.pathname;
        } catch (error) {
          return false;
        }
      };
      const showCommunityLinks = () => {
        if (!communityLinks || !communityLinks.hidden) return;
        communityLinks.hidden = false;
        window.setTimeout(() => window.dispatchEvent(new Event("resize")), 0);
      };
      const currentParentUrl = () => {
        if (window.parent === window) return "";
        try {
          return window.parent.location.href;
        } catch (error) {
          return document.referrer || "";
        }
      };

      if (isAuthorizedCommunityUrl(currentParentUrl())) {
        showCommunityLinks();
      }
      window.addEventListener("message", event => {
        if (window.parent === window || event.source !== window.parent) return;
        if (event.origin !== authorizedCommunityParent.origin) return;
        if (event.data?.type !== communityContextMessageType) return;
        if (isAuthorizedCommunityUrl(event.data.parentUrl)) showCommunityLinks();
      });

      const avatarRefreshToken = Date.now().toString(36);
      const refreshAvatarUrl = url => `${url}${url.includes("?") ? "&" : "?"}avatar_refresh=${avatarRefreshToken}`;
      // Poses fixas por nome: alguns acenam, alguns olham para o outro lado.
      const avatarPose = username => {
        const seed = [...username].reduce((sum, char) => (sum * 31 + char.codePointAt(0)) >>> 0, 7);
        return { action: seed % 4 === 0 ? "wav" : "std", direction: ["2", "3", "4"][(seed >>> 3) % 3] };
      };
      const avatarSource = (username, pose) => {
        const source = new URL("https://www.habbo.com.br/habbo-imaging/avatarimage");
        source.search = new URLSearchParams({ user: username, action: pose.action, direction: pose.direction, head_direction: "3", img_format: "png", gesture: "sml", headonly: "0", size: "l" });
        return source.href;
      };
      const fullAvatar = username => {
        const proxy = new URL("https://wsrv.nl/");
        proxy.search = new URLSearchParams({ url: avatarSource(username, avatarPose(username)), w: "128", h: "160", fit: "cover", a: "top", output: "png" });
        return refreshAvatarUrl(proxy.href);
      };
      const windowAvatar = (member, rank) => member.avatarUrl ? refreshAvatarUrl(member.avatarUrl)
        : rank === "leader" ? refreshAvatarUrl(avatarSource(member.name, { action: "wav", direction: "2" })) : fullAvatar(member.name);

      const tablerIcon = name => `<i class="ti ti-${name}" aria-hidden="true"></i>`;

      // Todos os ícones da interface usam o pacote oficial Tabler Icons.
      const icons = {
        admin: tablerIcon("star"),
        refresh: tablerIcon("refresh"),
        chart: tablerIcon("chart-bar"),
        assist: tablerIcon("lifebuoy"),
        coins: tablerIcon("coins"),
        shield: tablerIcon("shield"),
        book: tablerIcon("book")
      };

      let sections = [];
      let licenses = [];

      const legends = [
        ["L", "Licença/Reserva"], ["RL", "Retorno de Licença/Reserva"],
        ["G", "Graduação Pendente"], ["PA", "Projeto Aprovado"],
        ["DA", "Departamento de Aplicação"],
        ["CDC", "Comissão de Desenvolvimento Cultural"],
        ["SPP", "Serviço de Proteção dos Professores"],
        ["admin", "Conselho da Administração"], ["refresh", "Conselho da Atualização 1 e 2"],
        ["chart", "Conselho da Contabilidade"], ["assist", "Conselho da Assistência"],
        ["coins", "Conselho das Finanças"], ["shield", "Conselho da Segurança"],
        ["book", "Conselho da Documentação"]
      ];

      const escapeHtml = value => String(value).replace(/[&<>'"]/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;"
      })[char]);
      const memberProfileUrl = name => `https://system.policercc.com.br/perfil/${encodeURIComponent(name)}`;
      const renderMemberProfileLink = (name, strongClass = "") => `<a class="member-profile-link" href="${memberProfileUrl(name)}" target="_blank" rel="noopener noreferrer"><strong${strongClass ? ` class="${escapeHtml(strongClass)}"` : ""}>${escapeHtml(name)}</strong></a>`;

      const normalized = value => String(value ?? "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      const rankKeyForTitle = title => {
        const value = normalized(String(title).split(" [")[0]);
        if (value === "lider") return "leader";
        if (value === "vice-lider") return "vice";
        if (value === "conselho") return "council";
        if (value === "estagiarios") return "intern";
        if (value === "graduadores") return "graduate";
        if (value === "coordenadores") return "coordinator";
        return "professor";
      };
      const councilTitles = Object.fromEntries(legends.filter(([code]) => icons[code]));
      const councilTitle = icon => councilTitles[icon] || "Conselho da Administração";
      const councilMemberTitle = member => member?.councilRole || councilTitle(member?.icon);
      const badgeClass = tag => tag === "RL" ? "license returned" : tag === "L" ? "license" : tag === "PA" ? "project" : tag === "G" ? "pending" : "";
      const badgeText = (tag, member) => tag === "G" && member?.graduation ? `G (${member.graduation.elapsedDays}d)` : tag;
      const isSubgroupBadge = tag => /^(?:(?:L|VL)\.)?(?:DA|CDC|SPP)$/.test(String(tag).trim());
      const subgroupDetails = Object.freeze({
        DA: { name: "Departamento de Aplicação", preposition: "do" },
        SPP: { name: "Serviço de Proteção dos Professores", preposition: "do" },
        CDC: { name: "Comissão de Desenvolvimento Cultural", preposition: "da" }
      });
      const renderSubgroupBadge = tag => {
        const code = String(tag).trim().match(/(?:DA|CDC|SPP)$/)?.[0];
        const position = tag.startsWith("VL.") ? "Vice-líder" : tag.startsWith("L.") ? "Líder" : "Membro";
        const subgroup = subgroupDetails[code];
        const description = `${position} ${subgroup.preposition} ${subgroup.name}`;
        return `<span class="badge subgroup-badge subgroup-${code.toLowerCase()}" title="${escapeHtml(description)}" aria-label="${escapeHtml(description)}"><span class="subgroup-label">${escapeHtml(tag)}</span></span>`;
      };
      const splitSubgroupTags = tags => [...new Set((tags || []).flatMap(tag => {
        const parts = String(tag).split("|").map(part => part.trim().toUpperCase()).filter(Boolean);
        return parts.length && parts.every(isSubgroupBadge) ? parts : [String(tag).trim()];
      }).filter(Boolean))];
      const renderBadges = (tags, member) => splitSubgroupTags(tags).map(tag => {
        if (isSubgroupBadge(tag)) return renderSubgroupBadge(tag);
        return `<span class="badge ${badgeClass(tag)}">${escapeHtml(badgeText(tag, member))}</span>`;
      }).join("");
      const isLicenseBadge = tag => tag === "L" || tag === "RL";
      const isMemberOnLeave = member => (member.tags || []).includes("L");
      const renderLeaveIndicator = member => isMemberOnLeave(member)
        ? `<span class="vacancy-release-indicator" role="img" title="Vaga liberada" aria-label="Vaga liberada">${tablerIcon("lock-open")}</span>`
        : "";
      const renderLicenseBadges = tags => renderBadges((tags || []).filter(isLicenseBadge));
      const memberIndicatorCodes = member => {
        const tags = splitSubgroupTags(member.tags);
        const codes = new Set(tags);
        tags.forEach(tag => { if (isSubgroupBadge(tag)) codes.add(tag.match(/(?:DA|CDC|SPP)$/)[0]); });
        if (isGraduationOverdue(member)) codes.add("overdue");
        return Array.from(codes).join(" ");
      };
      const matchesIndicator = (element, value) => !value || (element.dataset.indicators || "").split(/\s+/).includes(value);
      const isGraduationOverdue = member => Boolean(member.graduation?.overdue);

      // Cada membro é uma janela do prédio; cada cargo, um andar.
      const renderWindow = (member, rank) => {
        const councilIcon = rank === "council" ? `<span class="featured-council-icon" role="img" aria-label="${escapeHtml(councilMemberTitle(member))}" title="${escapeHtml(councilMemberTitle(member))}">${icons[member.icon] || icons.admin}</span>` : "";
        const tags = renderLeaveIndicator(member) + renderLicenseBadges(member.tags) + renderBadges((member.tags || []).filter(tag => !isLicenseBadge(tag)), member);
        return `
        <article class="win member ${isMemberOnLeave(member) ? "is-on-leave" : ""} ${isGraduationOverdue(member) ? "is-graduation-overdue" : ""}" data-member="${escapeHtml(normalized(member.name))}" data-indicators="${escapeHtml(memberIndicatorCodes(member))}">
          <span class="sash" aria-hidden="true"><span class="pane"><img class="avatar-full" src="${escapeHtml(windowAvatar(member, rank))}" alt="" loading="lazy" decoding="async" width="128" height="160"></span></span>
          <div class="member-name">${councilIcon}${renderMemberProfileLink(member.name)}</div>
          <div class="member-dates"><span>${escapeHtml(member.start)}</span>${member.promoted ? `<span><span class="date-arrow" aria-hidden="true">${tablerIcon("arrow-narrow-right")}</span> ${escapeHtml(member.promoted)}</span>` : ""}</div>
          <div class="row-tags">${tags}</div>
        </article>`;
      };
      const emptyWindow = title => `<div class="win vacant" aria-hidden="true"${title ? ` title="${title}"` : ""}><span class="sash"><span class="pane"></span></span></div>`;

      // Pequenos desenhos em pixel: cada letra é uma cor.
      const spriteColors = { w: "#fff", s: "#dcbfe6", m: "#c23fca", p: "#ff9df5", k: "#23072b", v: "#57125b", b: "#6d2175", d: "#3d0b44", g: "#8b3a9c", h: "#a95bb9", y: "#ffe3fd", o: "#e07be0", r: "#8f3da3" };
      const sprite = (rows, kick = 0) => {
        const draw = (list, from) => list.map((row, y) => [...row.matchAll(/([a-z])\1*/g)].map(run => `<path fill="${spriteColors[run[1]]}" d="M${run.index} ${y + from}h${run[0].length}v1h-${run[0].length}z"/>`).join("")).join("");
        return `<svg viewBox="0 0 ${Math.max(...rows.map(row => row.length))} ${rows.length}" aria-hidden="true">${kick ? `<g class="kick">${draw(rows.slice(0, kick), 0)}</g>` : ""}${draw(rows.slice(kick), kick)}</svg>`;
      };
      const sprites = {
        chimney: sprite([
          "..kk....kk..", ".kkk....kkk.", ".kkk....kkk.", "..ww....ww..", "..mm....mm..", "..mm....mm..", "..mmm..mmm..", "...mm..mm...", "...mmmmmm...",
          ".ww.mmmm.www", "wwwwwwwwwwww", "wswwwwswwwws", ".bbbdbbbdbb.", ".dddddddddd.", ".bdbbbdbbbd.", ".dddddddddd.", ".bbbdbbbdbb.", ".dddddddddd."], 9),
        cat: sprite(["k...k.......", "kkkkk.....kk", "kykyk......k", "kkkkk......k", ".kkk......kk", ".mmmkkkkkkk.", ".kkkkkkkkk..", ".kkkkkkkkk..", ".kk.kk.kkk..", ".kk.kk.kkk.."]),
        man: sprite([
          "......kkk......", "...kkkkkkkkk...", "kkkkkkkkkkkkkkk", "...kkkkkkkkk.y.", "....kkkkkkk..y.", "....wwwwwww..y.", "...wwwwwwwss...", "...wwkwwwkws...", "...wwwwwwwws...",
          "...wwwwooooo...", "...wwwwwwwws...", "....wkkkkws....", "...mmmmmmmmm...", "..wwmmmwwwwss..", ".wwwwmmwwwwwss.", "wwwwwmmkwwwwwss", "wwwwwppwwwwwwss", "wwwwwwwkwwwwwss", "wwwwwwwwwwwwsss", ".wwwwwwkwwwwss.", "..wwwwwwwwsss.."]),
        tree: sprite([
          "........y........", ".......yyy.......", "........y........", ".......www.......", "......wwhhg......", ".....hhhpggg.....", "....hhhgggggg....", "......hhggg......",
          ".....wwwhggg.....", "....wwhhhgpgg....", "...hhphhggggggg..", "..hhhhhgggggggg..", ".....hhhgggg.....", "....wwwwhhggg....", "...wwhhhhgggpgg..", "..hhhhphhggggggg.", ".hhhhhhhgggggggg.", "hhyhhhhgggpgggggg", "hhhhhhhhggggggggg",
          ".......vvv.......", ".......vvv.......", ".....wwvvvww....."])
      };
      Object.assign(sprites, {
        hat: sprite(["......mmmm....", "....mmmmmmm...", "...mmmmmmmmm..", "..mmmmmmm.mmm.", "..mmmmmmmm..mm", ".mmmmmmmmm..ww", ".ommmmmmmmm.ww", "wwwwwwwwwwww..", "wwwwwwwwwwws..", ".sssssssssss.."]),
        bow: sprite([".ppp.......ppp.", "pppppp...pppppp", "pmmpppp.ppppmmp", "pmmmpppwpppmmmp", "pmmmpppwpppmmmp", "pmmpppp.ppppmmp", "pppppp...pppppp", ".pppp.p.p.pppp.", "....ppp.ppp....", "...ppp...ppp...", "...pp.....pp..."]),
        gifts: sprite([
          "....p.p...........", ".....p............", "..oooppooo........", "..mmmppmmm........", "..mmmppmmm....y.y.", "..mmmppmmm.....y..", "..mmmppmmm..vvyyvv", "ppppppppppp.bbyybb",
          "hhhhpphhhhh.bbyybb", "hhhhpphhhhh.yyyyyy", "ppppppppppp.bbyybb", "hhhhpphhhhh.bbyybb", "hhhhpphhhhh.bbyybb"]),
        deer: sprite([
          ".........r..r..", ".........r.rr..", "..........rr...", "..........rrr..", ".........rrrrr.", ".........rrrkrp", "w..rrrrrrrrrrr.", ".rrrrrrrrppp...", ".rrrrrrrrrr....", ".rrrrrrrrr.....", ".rr.r...r.rr...", "rr..r...r...r..", "k...k...k...k.."]),
        sled: sprite([
          "..........mmm.......", ".........mmmmm......", "........w.mmmmm.....", "..........wwwww.....", "...pp.....sskss.....", "..pppp...wwwwww.....", ".yyppyy..wwwwww.....", ".yyppyy.mmwwwmmm...y",
          "yyyyyyyymmmmmmmww.y.", "vvvvvvvvvvvvvvvv.vvy", "vmmmmmmmmmmmmmmmmmv.", ".vmmpmmmpmmmpmmmmv..", "..vvvvvvvvvvvvvvv...", "...y....y.....y...y.", ".yyyyyyyyyyyyyyyyyy."])
      });
      const block = (fill, ...boxes) => `<path fill="${fill}" d="${boxes.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h-${w}z`).join("")}"/>`;
      const cane = x => `<path d="M${x} 72V36q0-9 8-9t8 9v4" fill="none" stroke="#fff" stroke-width="6"/><path d="M${x} 72V36q0-9 8-9t8 9v4" fill="none" stroke="#e26fdc" stroke-width="6" stroke-dasharray="5 5"/>`;
      const pot = x => `<path fill="#a95bb9" d="M${x} 22l9 16h-5l8 15h-24l8-15h-5z"/><path fill="#fff" d="M${x} 22l5 9q-5 3-10 0zM${x - 8} 42h3v3h-3zM${x + 5} 46h3v3h-3z"/><path fill="#ff9df5" d="M${x - 3} 35h3v3h-3zM${x - 2} 47h3v3h-3zM${x + 3} 39h3v3h-3z"/>` + block("#e26fdc", [x - 8, 55, 16, 17]) + block("#fff", [x - 10, 53, 20, 5], [x - 2, 58, 4, 14]);
      const entrance = `<span class="door" aria-hidden="true"><svg viewBox="0 0 220 72">
        <path fill="#23072b" d="M70 72V28q0-26 40-26t40 26v44z"/><path fill="#ffe3fd" d="M76 30q0-22 34-22t34 22z"/><path stroke="#821f88" stroke-width="2" d="M110 8v22M93 11l8 19M127 11l-8 19"/>
        ${block("#a22ca9", [76, 32, 33, 40], [111, 32, 33, 40])}${block("#f6c9ff", [81, 37, 23, 17], [116, 37, 23, 17])}${block("#821f88", [81, 59, 23, 9], [116, 59, 23, 9])}${block("#ffe3fd", [104, 55, 3, 5], [113, 55, 3, 5])}
        <g fill="none"><circle cx="110" cy="33" r="11" stroke="#4d1660" stroke-width="8"/><circle cx="110" cy="33" r="11" stroke="#9c50b1" stroke-width="10" stroke-dasharray="1 1.500"/><circle cx="110" cy="33" r="11" stroke="#cf95dd" stroke-width="4" stroke-dasharray="1 3"/></g><path fill="#ff8df3" d="M110 44l-9-5v10zM110 44l9-5v10zM109 45l-5 10 4-2zM111 45l5 10-4-2z"/><path fill="#fff" d="M108 42h4v5h-4zM100 27h3v3h-3zM117 27h3v3h-3zM109 21h3v3h-3z"/>
        ${pot(48)}${pot(172)}${cane(14)}<g transform="matrix(-1 0 0 1 220 0)">${cane(14)}</g></svg></span>`;
      document.querySelectorAll(".directory-title").forEach(title => title.insertAdjacentHTML("beforeend", `<span class="hat" aria-hidden="true">${sprites.hat}</span>`));
      document.querySelectorAll(".hero").forEach(hero => hero.insertAdjacentHTML("beforeend", `<span class="bow" aria-hidden="true">${sprites.bow}</span>`));
      document.querySelector(".ground").insertAdjacentHTML("beforeend", entrance);
      document.querySelector(".moon").insertAdjacentHTML("afterend", `<div class="sleigh"><span class="sled">${sprites.sled}</span><span class="deer">${sprites.deer}</span><span class="deer">${sprites.deer}</span></div>`);
      const floorExtras = {
        vice: `<span class="critter chimney">${sprites.chimney}</span><span class="critter gifts">${sprites.gifts}</span><span class="garland"></span>`,
        council: `<span class="garland pine-swag"></span><span class="critter cat">${sprites.cat}</span>`,
        intern: '<span class="garland"></span>',
        graduate: '<span class="garland pine-swag"></span>',
        coordinator: '<span class="garland"></span>',
        professor: '<span class="garland pine-swag"></span>'
      };
      document.querySelectorAll(".street").forEach(street => street.insertAdjacentHTML("afterbegin", `<span class="tree" aria-hidden="true">${sprites.tree}</span><span class="pile" aria-hidden="true">${sprites.gifts}</span><span class="man" aria-hidden="true">${sprites.man}</span>`));

      // Abrir um painel fecha o outro, para nunca se sobreporem.
      const panels = [...document.querySelectorAll("#directoryPage .utility-spoiler")];
      panels.forEach(panel => panel.querySelector("summary").addEventListener("click", () => panels.forEach(other => { if (other !== panel) other.open = false; })));
      const renderSection = section => {
        const rank = rankKeyForTitle(section.title);
        const extras = floorExtras[rank] || "";
        const capacity = Number(String(section.count).split("/")[1]) || 0;
        const vacancies = Math.min(40, Math.max(0, capacity - section.members.length));
        return `<section class="rank${extras.includes("garland") ? " has-garland" : ""}" data-section data-rank="${rank}">
          ${extras}
          <div class="rank-head"><h2 class="rank-heading">${escapeHtml(section.title)}</h2><span class="count">${escapeHtml(section.count)}</span></div>
          <div class="windows">${section.members.map(member => renderWindow(member, rank)).join("")}${emptyWindow("Vaga livre").repeat(vacancies)}</div>
        </section>`;
      };

      const SHEET_ID = "1KQXx7TFtbNzMYHzOM5LMT7Fh61hiGOKZHux4K3Q6YpM";
      const SHEET_GID = "2141619597";
      const SHEET_RANGE = "V:AH";
      const SHEET_CONFIG_RANGE = "A1:G18";
      const CONFIG_CSS_VARIABLES = [
        "--purple", "--purple-dark", "--purple-deep", "--purple-bright",
        "--purple-role", "--lilac", "--lilac-soft", "--lilac-muted",
        "--ink", "--white", "--green", "--discord", "--project",
        "--pending", "--danger", "--danger-soft", "--shadow"
      ];
      const CONFIG_CSS_VARIABLES_BY_TITLE = {
        "1º cor": "--purple",
        "2º cor": "--purple-dark",
        "l/rl": "--purple-deep",
        "3º cor": "--purple-bright",
        "subgrupos": "--purple-role",
        "4º cor": "--lilac",
        "5º cor": "--lilac-soft",
        "6º cor": "--lilac-muted",
        "7º cor": "--ink",
        "8º cor": "--white",
        "whatsapp": "--green",
        "discord": "--discord",
        "pa": "--project",
        "g": "--pending",
        "9º cor": "--danger",
        "10º cor": "--danger-soft",
        "11º cor": "--shadow"
      };
      const sheetMonths = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
      const siteConfig = { capacities: {}, colors: {} };
      const SHEET_CACHE_KEY = "profMemberDirectorySheetCacheV5";
      const SHEET_CACHE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
      let currentSheetRows = null;
      let membersSavedAt = 0;
      let membersLoading = false;
      const mainStatus = document.getElementById("mainStatus");
      const mainStatusText = document.getElementById("mainStatusText");
      const mainRetry = document.getElementById("mainRetry");
      const showMainStatus = (message, retry = false) => {
        mainStatus.hidden = !message;
        mainStatusText.textContent = message;
        mainRetry.hidden = !retry;
        mainRetry.disabled = membersLoading;
      };
      const validDateParts = (year, month, day) => {
        const date = new Date(Date.UTC(year, month, day));
        return year >= 1900 && date.getUTCFullYear() === year && date.getUTCMonth() === month && date.getUTCDate() === day
          ? { year, month, day } : null;
      };
      const parseDirectoryDate = value => {
        const text = String(value ?? "").trim();
        let match = text.match(/^Date\((\d{4}),(\d{1,2}),(\d{1,2})(?:,|\))/);
        if (match) return validDateParts(Number(match[1]), Number(match[2]), Number(match[3]));
        match = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T)/);
        if (match) return validDateParts(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
        match = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:$|\s)/);
        if (match) return validDateParts(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
        match = text.match(/^(\d{1,2})\s+([A-Za-zÀ-ÿ.]+)\s+(\d{4})$/);
        if (!match) return null;
        const month = sheetMonths.findIndex(label => normalized(label) === normalized(match[2]).replace(/\.$/, "").slice(0, 3));
        return month >= 0 ? validDateParts(Number(match[3]), month, Number(match[1])) : null;
      };
      const dateStamp = parts => parts ? Date.UTC(parts.year, parts.month, parts.day) : NaN;
      const todayParts = () => {
        const now = new Date();
        return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
      };
      const activeLicenseAt = (start, end, reference) => {
        const from = dateStamp(start), to = dateStamp(end), when = dateStamp(reference);
        return Number.isFinite(from) && Number.isFinite(when) && when >= from && (!Number.isFinite(to) || when <= to);
      };
      const departmentTagsFromValue = (value, code = "") => {
        if (value === true || /^(?:true|sim|1)$/i.test(String(value).trim())) return code ? [code] : [];
        return [...new Set(String(value ?? "").toUpperCase().match(/\b(?:(?:VL|L)\.)?(?:DA|CDC|SPP)\b/g) || [])];
      };

      const sheetCell = (row, index) => row?.c?.[index] || null;
      const sheetValue = (row, index) => sheetCell(row, index)?.v ?? "";
      const sheetBoolean = (row, index) => {
        const value = sheetValue(row, index);
        return value === true || String(value).toLowerCase() === "true";
      };
      const sheetMemberName = cell => {
        if (!cell) return "";
        const raw = cell.v ?? cell.f ?? "";
        const dateMatch = String(raw).match(/^Date\((\d+),(\d+),(\d+)\)/);
        if (dateMatch) {
          const year = Number(dateMatch[1]);
          const month = Number(dateMatch[2]);
          const day = Number(dateMatch[3]);
          const serial = Math.round((Date.UTC(year, month, day) - Date.UTC(1899, 11, 30)) / 86400000);
          return String(serial);
        }
        if (typeof raw === "string") {
          const formattedMatch = raw.trim().match(/^(\d{1,2})\s+([A-Za-zÀ-ÿ.]+)\.?\s+(\d{4})$/);
          if (formattedMatch) {
            const day = Number(formattedMatch[1]);
            const monthStr = normalized(formattedMatch[2]).slice(0, 3);
            const monthIndex = sheetMonths.findIndex(m => normalized(m).slice(0, 3) === monthStr);
            const year = Number(formattedMatch[3]);
            if (monthIndex >= 0 && year > 2050) {
              const serial = Math.round((Date.UTC(year, monthIndex, day) - Date.UTC(1899, 11, 30)) / 86400000);
              return String(serial);
            }
          }
        }
        return String(raw).trim();
      };
      const sheetDateParts = cell => parseDirectoryDate(cell?.v) || parseDirectoryDate(cell?.f);

      const formatSheetDate = cell => {
        const date = sheetDateParts(cell);
        if (!date) return String(cell?.f || cell?.v || "").replace(/\./g, "");
        const day = String(date.day).padStart(2, "0");
        return `${day} ${sheetMonths[date.month]} ${date.year}`;
      };
      const formatLicenseDateText = value => {
        const match = String(value || "").match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
        if (!match) return String(value || "");
        return `${match[1]} ${sheetMonths[Number(match[2]) - 1]} ${match[3]}`;
      };
      const isActiveLicense = (startCell, returnCell) => activeLicenseAt(sheetDateParts(startCell), sheetDateParts(returnCell), todayParts());

      const graduationAt = (entry, reference) => {
        if (!entry || !reference) return null;
        const elapsedDays = Math.max(0, Math.floor((dateStamp(reference) - dateStamp(entry)) / 86400000));
        return {
          elapsedDays,
          remainingDays: Math.max(0, 7 - elapsedDays),
          overdueDays: Math.max(0, elapsedDays - 7),
          overdue: elapsedDays > 7
        };
      };
      const graduationDeadlineFromEntry = entryCell => graduationAt(sheetDateParts(entryCell), todayParts());
      const councilIconForRole = role => {
        const value = normalized(role);
        if (value.includes("administracao")) return "admin";
        if (value.includes("atualizacao")) return "refresh";
        if (value.includes("contabilidade")) return "chart";
        if (value.includes("assistencia")) return "assist";
        if (value.includes("financas")) return "coins";
        if (value.includes("seguranca")) return "shield";
        if (value.includes("documentacao")) return "book";
        return "admin";
      };
      const sectionDefinitions = [
        { key: "leader", title: "LÍDER", type: "featured", capacity: 1 },
        { key: "vice", title: "VICE-LÍDER", type: "featured", capacity: 2 },
        { key: "council", title: "CONSELHO", type: "council", capacity: 8 },
        { key: "intern", title: "ESTAGIÁRIOS", type: "avatars", capacity: 5 },
        { key: "graduate", title: "GRADUADORES", type: "avatars", capacity: 6 },
        { key: "coordinator", title: "COORDENADORES", type: "compact", capacity: 10 },
        { key: "professor", title: "PROFESSORES", type: "compact", capacity: 30 }
      ];
      const sectionKeyForRole = role => {
        const value = normalized(role).replace(/[‐‑–—]/g, "-").replace(/\(a\)/g, "").replace(/\s+/g, " ");
        if (value === "lider") return "leader";
        if (/^vice[ -]?lider$/.test(value)) return "vice";
        if (/^(?:conselho|conselheir[oa]s?)(?:\s|$)/.test(value)) return "council";
        if (/^estagiari[oa]s?$/.test(value)) return "intern";
        if (/^graduador(?:a|es|as)?$/.test(value)) return "graduate";
        if (/^coordenador(?:a|es|as)?$/.test(value)) return "coordinator";
        if (/^professor(?:a|es|as)?$/.test(value)) return "professor";
        return "";
      };

      const validConfigUrl = value => {
        try {
          const url = new URL(String(value || "").trim());
          return /^https?:$/.test(url.protocol) ? url.href : "";
        } catch (error) {
          return "";
        }
      };
      const parseSiteConfigRows = rows => {
        const firstDataRow = rows?.[1] || null;
        const colors = {};
        (rows || []).slice(1).forEach((row, index) => {
          const title = normalized(sheetValue(row, 1)).replace(/\s+/g, " ").trim();
          const variable = CONFIG_CSS_VARIABLES_BY_TITLE[title] || CONFIG_CSS_VARIABLES[index];
          const value = String(sheetValue(row, 2) || "").trim();
          if (!variable) return;
          if (!value) return;
          const valid = variable === "--shadow"
            ? CSS.supports("box-shadow", value)
            : CSS.supports("color", value);
          if (valid) colors[variable] = value;
        });

        const capacities = {};
        (rows || []).slice(1).forEach(row => {
          const key = sectionKeyForRole(String(sheetValue(row, 3) || "").trim());
          const capacity = Number.parseInt(sheetValue(row, 4), 10);
          if (key && Number.isFinite(capacity) && capacity >= 0) capacities[key] = capacity;
        });

        return {
          banner: validConfigUrl(sheetValue(firstDataRow, 0)),
          discord: validConfigUrl(sheetValue(firstDataRow, 5)),
          whatsapp: validConfigUrl(sheetValue(firstDataRow, 6)),
          colors,
          capacities
        };
      };
      const applySiteConfig = config => {
        siteConfig.colors = config.colors || {};
        siteConfig.capacities = config.capacities || {};
        siteConfig.banner = validConfigUrl(config.banner);
        siteConfig.discord = validConfigUrl(config.discord);
        siteConfig.whatsapp = validConfigUrl(config.whatsapp);
        Object.entries(siteConfig.colors).forEach(([variable, value]) => {
          if (!CONFIG_CSS_VARIABLES.includes(variable)) return;
          if (CSS.supports(variable === "--shadow" ? "box-shadow" : "color", value)) document.documentElement.style.setProperty(variable, value);
        });
        if (siteConfig.banner) {
          document.querySelectorAll(".hero img").forEach(image => { image.src = siteConfig.banner; });
        }
        if (siteConfig.discord) document.getElementById("discordLink").href = siteConfig.discord;
        if (siteConfig.whatsapp) document.getElementById("whatsappLink").href = siteConfig.whatsapp;
      };
      const applyConfiguredCapacities = directorySections => {
        directorySections.forEach(section => {
          const key = section.key || rankKeyForTitle(section.title);
          const capacity = siteConfig.capacities[key];
          if (!Number.isFinite(capacity)) return;
          section.capacity = capacity;
          section.count = `${String(section.members.length).padStart(2, "0")}/${String(capacity).padStart(2, "0")}`;
        });
        return directorySections;
      };
      const councilNameForSort = role => String(role || "")
        .replace(/^Conselheir[oa]\(a\)\s+(?:da|das|do|dos|de)\s+/i, "")
        .replace(/^Conselho\s+(?:da|das|do|dos|de)\s+/i, "")
        .trim();
      const directoryDateStamp = value => {
        const stamp = dateStamp(parseDirectoryDate(value));
        return Number.isFinite(stamp) ? stamp : Number.POSITIVE_INFINITY;
      };
      const compareMemberNames = (a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" });
      const compareMemberDates = field => (a, b) => {
        const dateA = directoryDateStamp(a[field] || a.start);
        const dateB = directoryDateStamp(b[field] || b.start);
        return dateA - dateB || compareMemberNames(a, b);
      };
      const sortDirectorySections = directorySections => {
        directorySections.forEach(section => {
          const key = section.key || rankKeyForTitle(section.title);
          if (key === "council") {
            section.members.sort((a, b) => {
              const councilA = normalized(a.councilName || councilNameForSort(councilTitle(a.icon)));
              const councilB = normalized(b.councilName || councilNameForSort(councilTitle(b.icon)));
              return councilA.localeCompare(councilB, "pt-BR") || compareMemberNames(a, b);
            });
          } else if (["leader", "vice", "graduate", "coordinator"].includes(key)) {
            section.members.sort(compareMemberDates("promoted"));
          } else if (key === "professor") {
            section.members.sort(compareMemberDates("start"));
          }
        });
        return directorySections;
      };
      const sheetRowsToDirectories = rows => {
        const generatedSections = sectionDefinitions.map(section => ({
          ...section,
          capacity: siteConfig.capacities[section.key] ?? section.capacity,
          members: []
        }));
        const generatedLicenses = [];

        (rows || []).forEach(row => {
          const role = String(sheetValue(row, 0)).trim();
          const name = sheetMemberName(sheetCell(row, 1));
          const key = sectionKeyForRole(role);
          if (!role || !name || !key) return;

          const licenseStartCell = sheetCell(row, 5);
          const licenseReturnCell = sheetCell(row, 7);
          const onLeave = !sheetBoolean(row, 8) && isActiveLicense(licenseStartCell, licenseReturnCell);
          const hasPendingGraduation = sheetBoolean(row, 4) && (key === "coordinator" || key === "professor");
          const tags = [];
          if (onLeave) tags.push("L");
          if (!onLeave && sheetBoolean(row, 8)) tags.push("RL");
          if (sheetBoolean(row, 9)) tags.push("PA");
          if (hasPendingGraduation) tags.push("G");
          const departmentRoles = ["DA", "CDC", "SPP"].flatMap((code, index) => departmentTagsFromValue(sheetValue(row, index + 10), code));
          if (departmentRoles.length) tags.push(departmentRoles.join(" | "));

          const member = {
            name,
            start: formatSheetDate(sheetCell(row, 2)),
            promoted: formatSheetDate(sheetCell(row, 3)),
            tags
          };
          if (hasPendingGraduation) {
            const graduationStartCell = sheetDateParts(sheetCell(row, key === "coordinator" ? 3 : 2)) ? sheetCell(row, key === "coordinator" ? 3 : 2) : sheetCell(row, 2);
            member.graduation = graduationDeadlineFromEntry(graduationStartCell);
          }
          if (key === "council") {
            member.icon = councilIconForRole(role);
            member.councilRole = role;
            member.councilName = councilNameForSort(role);
          }
          generatedSections.find(section => section.key === key)?.members.push(member);

          if (onLeave) {
            generatedLicenses.push([
              role,
              name,
              member.start,
              member.promoted,
              formatSheetDate(licenseStartCell),
              formatSheetDate(licenseReturnCell)
            ]);
          }
        });

        sortDirectorySections(generatedSections);
        generatedSections.forEach(section => {
          section.count = `${String(section.members.length).padStart(2, "0")}/${String(section.capacity).padStart(2, "0")}`;
          delete section.key;
          delete section.capacity;
        });
        return { sections: generatedSections, licenses: generatedLicenses };
      };

      const requestJsonp = ({ prefix, url, parse, timeoutMessage, errorMessage }) => new Promise((resolve, reject) => {
        const callbackName = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2)}`;
        const script = document.createElement("script");
        let settled = false;
        const timeout = window.setTimeout(() => finish(new Error(timeoutMessage)), 8000);
        const cleanup = () => {
          window.clearTimeout(timeout);
          script.remove();
          try { delete window[callbackName]; } catch (error) { window[callbackName] = undefined; }
        };
        const finish = (error, payload) => {
          if (settled) return;
          settled = true;
          cleanup();
          error ? reject(error) : resolve(payload);
        };
        window[callbackName] = payload => {
          try { finish(null, parse(payload)); }
          catch (error) { finish(error); }
        };
        script.onerror = () => finish(new Error(errorMessage));
        try {
          script.src = url(callbackName);
          document.head.appendChild(script);
        } catch (error) { finish(error); }
      });
      const requestSheetRange = (range, headers = null) => requestJsonp({
        prefix: "__sheetCallback",
        timeoutMessage: "Tempo limite ao carregar a planilha.",
        errorMessage: "Não foi possível acessar a planilha.",
        url: callbackName => {
          const query = new URLSearchParams({ gid: SHEET_GID, range, tqx: `responseHandler:${callbackName}` });
          if (headers !== null) query.set("headers", String(headers));
          return `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?${query}`;
        },
        parse: payload => {
          if (payload?.status !== "ok" || !payload?.table?.rows) throw new Error("A planilha não retornou dados válidos.");
          return payload;
        }
      });
      const requestSheetData = () => requestSheetRange(SHEET_RANGE);
      const requestSiteConfig = () => requestSheetRange(SHEET_CONFIG_RANGE, 0);

      const standardRole = title => ({
        "LÍDER": "Líder",
        "VICE-LÍDER": "Vice-líder",
        "CONSELHO": "Conselheiro(a)",
        "ESTAGIÁRIOS": "Estagiário(a)",
        "GRADUADORES": "Graduador(a)",
        "COORDENADORES": "Coordenador(a)",
        "PROFESSORES": "Professor(a)"
      })[title.split(" [")[0]] || title.split(" [")[0];

      const standardTag = (tag, member) => `[${String(badgeText(tag, member)).replace(/\s*\|\s*/g, "/")}]`;
      const renderStandardTag = (tag, member) => splitSubgroupTags([tag]).map(part => isSubgroupBadge(part)
        ? renderSubgroupBadge(part)
        : isLicenseBadge(part) || part === "G" || part === "PA" ? renderBadges([part], member)
        : `<span class="standard-tag">${escapeHtml(standardTag(part, member))}</span>`).join("");
      const standardCopyText = member => {
        const promoted = member.promoted ? ` > ${member.promoted}` : "";
        const tags = (member.tags || []).map(tag => standardTag(tag, member)).join(" ");
        return `${member.name} | ${member.start}${promoted}${tags ? ` ${tags}` : ""}`;
      };
      const renderStandardRow = (section, member) => `
        <div class="standard-row member ${isMemberOnLeave(member) ? "is-on-leave" : ""} ${isGraduationOverdue(member) ? "is-graduation-overdue" : ""}" role="listitem" data-member="${escapeHtml(normalized(member.name))}" data-indicators="${escapeHtml(memberIndicatorCodes(member))}" data-rank="${rankKeyForTitle(section.title)}">
          <div class="standard-row-content">
          <span class="standard-role">${escapeHtml(standardRole(section.title))}</span>
          ${renderMemberProfileLink(member.name, "standard-name")}
          <span class="standard-divider">|</span>
          <span class="standard-dates">${escapeHtml(member.start)}${member.promoted ? ` <span class="date-arrow" aria-hidden="true">${tablerIcon("arrow-narrow-right")}</span> <strong>${escapeHtml(member.promoted)}</strong>` : ""}</span>
          ${(member.tags || []).length ? `<span class="standard-tags">${renderLeaveIndicator(member)}${member.tags.filter(isLicenseBadge).map(tag => renderStandardTag(tag, member)).join("")}${member.tags.filter(tag => !isLicenseBadge(tag)).map(tag => renderStandardTag(tag, member)).join("")}</span>` : ""}
          </div>
          <button class="standard-copy-button" type="button" data-copy-text="${escapeHtml(standardCopyText(member))}" aria-label="Copiar dados de ${escapeHtml(member.name)}" title="Copiar">
            ${tablerIcon("copy")}
          </button>
        </div>`;

      const memberDirectory = document.getElementById("memberDirectory");
      const standardDirectory = document.getElementById("standardDirectory");
      const directorySkeleton = document.getElementById("directorySkeleton");
      const licenseList = document.getElementById("licenseList");
      const writeClipboardText = async text => {
        if (navigator.clipboard?.writeText) {
          try {
            await navigator.clipboard.writeText(text);
            return true;
          } catch (error) { /* usa o método de compatibilidade abaixo */ }
        }

        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.setAttribute("readonly", "");
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        document.body.appendChild(textArea);
        textArea.select();
        textArea.setSelectionRange(0, textArea.value.length);
        try { return document.execCommand("copy"); }
        finally { textArea.remove(); }
      };

      const copyFeedback = new WeakMap();
      standardDirectory.addEventListener("click", async event => {
        const button = event.target instanceof Element ? event.target.closest(".standard-copy-button") : null;
        if (!button) return;

        let feedback = copyFeedback.get(button);
        if (!feedback) {
          feedback = { label: button.getAttribute("aria-label") || "Copiar", timer: null, busy: false };
          copyFeedback.set(button, feedback);
        }
        if (feedback.busy) return;
        feedback.busy = true;
        window.clearTimeout(feedback.timer);
        const restoreFocus = document.activeElement === button;
        button.classList.remove("is-copied", "is-copy-error");
        try {
          const copied = await writeClipboardText(button.dataset.copyText || "");
          if (!copied) throw new Error("Falha ao copiar");
          button.classList.add("is-copied");
          button.setAttribute("aria-label", "Copiado!");
          button.title = "Copiado!";
        } catch (error) {
          button.classList.add("is-copy-error");
          button.setAttribute("aria-label", "Não foi possível copiar");
          button.title = "Não foi possível copiar";
        } finally {
          feedback.busy = false;
          if (restoreFocus && button.isConnected && !standardDirectory.hidden && document.activeElement === document.body) button.focus({ preventScroll: true });
          feedback.timer = window.setTimeout(() => {
            button.classList.remove("is-copied", "is-copy-error");
            button.setAttribute("aria-label", feedback.label);
            button.title = "Copiar";
          }, 1600);
        }
      });
      const motionPreference = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
      const pendingReveals = new Set();
      const revealElement = element => {
        if (motionPreference.matches) return;
        element.classList.add(element.matches(".member:not(.standard-row)") ? "motion-details" : "motion-reveal");
      };
      const revealObserver = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          revealElement(entry.target);
          revealObserver.unobserve(entry.target);
          pendingReveals.delete(entry.target);
        });
      }, { threshold: .08 }) : null;
      const revealDirectory = container => {
        if (motionPreference.matches || !container) return;
        pendingReveals.forEach(element => {
          if (!element.isConnected) { revealObserver?.unobserve(element); pendingReveals.delete(element); }
        });
        container.querySelectorAll(".rank, .member").forEach((element, index) => {
          if (element.classList.contains("motion-reveal") || element.classList.contains("motion-details") || pendingReveals.has(element)) return;
          element.style.setProperty("--reveal-delay", `${Math.min(index % 5, 4) * 35}ms`);
          if (revealObserver) { pendingReveals.add(element); revealObserver.observe(element); }
          else revealElement(element);
        });
      };
      const animatePanel = panel => {
        if (motionPreference.matches || !panel) return;
        panel.classList.remove("motion-switch");
        requestAnimationFrame(() => { if (!motionPreference.matches && panel.isConnected && !panel.hidden) panel.classList.add("motion-switch"); });
      };
      motionPreference.addEventListener?.("change", () => {
        if (motionPreference.matches) {
          revealObserver?.disconnect();
          pendingReveals.clear();
          document.querySelectorAll(".motion-reveal, .motion-switch, .motion-details").forEach(element => element.classList.remove("motion-reveal", "motion-switch", "motion-details"));
        } else document.querySelectorAll("#memberDirectory, #standardDirectory, #timeMachineBody").forEach(revealDirectory);
      });
      const renderLicenseGroups = (entries, formatDate = formatLicenseDateText) => {
        if (!entries.length) return '<p class="license-empty">Nenhum membro em licença/reserva no momento.</p>';
        const groups = [
          { title: "Liderança", icon: "crown", keys: ["leader", "vice"] },
          { title: "Conselho", icon: "users-group", keys: ["council"] },
          { title: "Estagiários", icon: "user-plus", keys: ["intern"] },
          { title: "Graduadores", icon: "school", keys: ["graduate"] },
          { title: "Coordenadores", icon: "hierarchy-3", keys: ["coordinator"] },
          { title: "Professores", icon: "chalkboard", keys: ["professor"] }
        ];
        return groups.map(group => {
          const members = entries.filter(([role]) => group.keys.includes(sectionKeyForRole(role)));
          if (!members.length) return "";
          return `<section class="license-group">
            <h3 class="license-group-heading"><span class="license-group-icon" aria-hidden="true">${tablerIcon(group.icon)}</span><span>${escapeHtml(group.title)}</span><span class="license-group-count" aria-label="${members.length} membro${members.length === 1 ? "" : "s"}">${members.length}</span></h3>
            <div class="license-group-members">${members.map(([role, name, start, promoted, from, to]) => `
              <div class="license-row">
                <div class="license-member" title="${escapeHtml(role)}">
                  ${renderMemberProfileLink(name, "license-name")}
                  <div class="license-dates"><span class="license-date-label">Entrada</span><span title="Data de entrada">${escapeHtml(formatDate(start))}</span>${promoted ? `<span class="date-arrow" aria-hidden="true">${tablerIcon("arrow-narrow-right")}</span><span class="license-date-label">Promoção</span><strong title="Data de promoção">${escapeHtml(formatDate(promoted))}</strong>` : ""}</div>
                </div>
                <div class="license-period"><span class="license-period-label">${tablerIcon("calendar-time")}Período de licença</span><span class="license-period-dates"><span class="license-boundary">${escapeHtml(formatDate(from))}</span>${to ? `<span class="sr-only">até</span><span class="date-arrow" aria-hidden="true">${tablerIcon("arrow-narrow-right")}</span><span class="license-boundary">${escapeHtml(formatDate(to))}</span>` : '<span class="license-date-label">· Sem término informado</span>'}</span></div>
              </div>`).join("")}</div>
          </section>`;
        }).join("");
      };

      const renderDirectories = (applyFilter = false) => {
        applyConfiguredCapacities(sections);
        sortDirectorySections(sections);
        memberDirectory.innerHTML = sections.map(renderSection).join("");
        standardDirectory.innerHTML = sections.flatMap(section => section.members.map(member => renderStandardRow(section, member))).join("");
        revealDirectory(memberDirectory);
        revealDirectory(standardDirectory);
        licenseList.innerHTML = renderLicenseGroups(licenses);
        if (applyFilter) {
          filterMembers();
          memberDirectory.querySelectorAll("img").forEach(image => image.addEventListener("load", () => sendHeight(true), { once: true }));
          sendHeight(true);
        }
      };
      const restoreSheetCache = () => {
        try {
          const cached = JSON.parse(localStorage.getItem(SHEET_CACHE_KEY) || "null");
          const age = Date.now() - Number(cached?.savedAt || 0);
          if (!cached || age < 0 || age > SHEET_CACHE_MAX_AGE || !Array.isArray(cached.rows)) return false;
          if (cached.config && typeof cached.config === "object") applySiteConfig(cached.config);
          const generated = sheetRowsToDirectories(cached.rows);
          currentSheetRows = cached.rows;
          membersSavedAt = Number(cached.savedAt);
          sections = generated.sections;
          licenses = generated.licenses;
          return true;
        } catch (error) { return false; }
      };
      const saveSheetCache = () => {
        if (!currentSheetRows || !membersSavedAt) return;
        try {
          localStorage.setItem(SHEET_CACHE_KEY, JSON.stringify({ savedAt: membersSavedAt, config: siteConfig, rows: currentSheetRows }));
        } catch (error) { /* cache indisponível ou sem espaço */ }
      };
      
      restoreSheetCache();
      renderDirectories();
      const legendGroups = [
        { title: "Status dos membros", kind: "status", items: legends.filter(([code]) => !isSubgroupBadge(code) && !icons[code]) },
        { title: "Subgrupos", kind: "subgroups", items: legends.filter(([code]) => isSubgroupBadge(code)) },
        { title: "Áreas do conselho", kind: "council", items: legends.filter(([code]) => icons[code]) }
      ];
      const renderLegendItem = ([code, label]) => {
        const symbol = isSubgroupBadge(code) ? renderSubgroupBadge(code)
          : icons[code] ? `<span class="council-icon legend-icon" aria-hidden="true">${icons[code]}</span>`
          : renderBadges([code]);
        return `<div class="legend-item" data-legend-code="${escapeHtml(code)}">
          <span class="legend-symbol">${symbol}</span><span class="legend-copy"><span class="legend-label">${escapeHtml(label)}</span></span>
        </div>`;
      };
      document.getElementById("legendList").innerHTML = legendGroups.map(group => `
        <section class="legend-group legend-group-${group.kind}"><h3 class="legend-group-heading">${escapeHtml(group.title)}</h3>
          <div class="legend-group-items">${group.items.map(renderLegendItem).join("")}</div>
          ${group.kind === "subgroups" ? '<p class="legend-note"><strong>L.</strong> Líder <span aria-hidden="true">·</span> <strong>VL.</strong> Vice-líder</p>' : ""}
        </section>`).join("");

      const searchInput = document.getElementById("searchInput");
      const clearSearch = document.getElementById("clearSearch");
      const rankFilter = document.getElementById("rankFilter");
      const indicatorFilter = document.getElementById("indicatorFilter");
      const emptyState = document.getElementById("emptyState");
      const viewModeToggle = document.getElementById("viewModeToggle");
      const documentIcon = viewModeToggle.querySelector(".mode-icon-document");
      const gridIcon = viewModeToggle.querySelector(".mode-icon-grid");
      let viewMode = "modern";

      const filterMembers = () => {
        const term = normalized(searchInput.value.trim());
        const selectedRank = rankFilter.value;
        const selectedIndicator = indicatorFilter.value;
        memberDirectory.classList.toggle("is-filtered", Boolean(term || selectedIndicator));
        let modernVisibleTotal = 0;
        memberDirectory.querySelectorAll("[data-section]").forEach(section => {
          const rankMatches = !selectedRank || section.dataset.rank === selectedRank;
          let visibleInSection = 0;
          section.querySelectorAll("[data-member]").forEach(member => {
            const visible = rankMatches && matchesIndicator(member, selectedIndicator) && (!term || member.dataset.member.includes(term));
            member.hidden = !visible;
            if (visible) visibleInSection += 1;
          });
          section.hidden = visibleInSection === 0;
          modernVisibleTotal += visibleInSection;
        });

        let standardVisibleTotal = 0;
        standardDirectory.querySelectorAll("[data-member]").forEach(member => {
          const rankMatches = !selectedRank || member.dataset.rank === selectedRank;
          const visible = rankMatches && matchesIndicator(member, selectedIndicator) && (!term || member.dataset.member.includes(term));
          member.hidden = !visible;
          if (visible) standardVisibleTotal += 1;
        });

        const visibleTotal = viewMode === "standard" ? standardVisibleTotal : modernVisibleTotal;
        emptyState.hidden = visibleTotal > 0 || membersLoading;
        clearSearch.classList.toggle("visible", Boolean(searchInput.value));
        sendHeight();
      };

      const setViewMode = (mode, persist = true) => {
        viewMode = mode === "standard" ? "standard" : "modern";
        const isStandard = viewMode === "standard";
        memberDirectory.hidden = isStandard || membersLoading;
        standardDirectory.hidden = !isStandard || membersLoading;
        viewModeToggle.setAttribute("aria-pressed", String(isStandard));
        viewModeToggle.setAttribute("aria-label", isStandard ? "Alternar para modo moderno" : "Alternar para modo padrão");
        viewModeToggle.title = isStandard ? "Alternar para modo moderno" : "Alternar para modo padrão";
        documentIcon.hidden = !isStandard;
        gridIcon.hidden = isStandard;
        animatePanel(isStandard ? standardDirectory : memberDirectory);
        if (persist) {
          try { localStorage.setItem("memberDirectoryView", viewMode); } catch (error) { /* armazenamento indisponível */ }
        }
        filterMembers();
        sendHeight(true);
      };

      const loadMembersFromSheet = async () => {
        if (membersLoading) return;
        membersLoading = true;
        memberDirectory.setAttribute("aria-busy", "true");
        standardDirectory.setAttribute("aria-busy", "true");
        showMainStatus("");
        directorySkeleton.querySelector(".loading-skeleton-shapes").innerHTML = [1, 3, 8].map(timeMachineSkeletonRank).join("");
        directorySkeleton.hidden = false;
        setViewMode(viewMode, false);
        const [configResult, membersResult] = await Promise.allSettled([requestSiteConfig(), requestSheetData()]);
        let freshMembers = false, freshConfig = false;
        if (configResult.status === "fulfilled") {
          try { applySiteConfig(parseSiteConfigRows(configResult.value.table.rows)); freshConfig = true; }
          catch (error) { console.warn("A configuração local foi mantida.", error); }
        }
        if (membersResult.status === "fulfilled") {
          try {
            const rows = membersResult.value.table.rows;
            const generated = sheetRowsToDirectories(rows);
            if (!generated.sections.some(section => section.members.length) && rows.some(row => String(sheetValue(row, 0)).trim() && String(sheetValue(row, 1)).trim())) throw new Error("A planilha retornou cargos desconhecidos.");
            currentSheetRows = rows;
            membersSavedAt = Date.now();
            sections = generated.sections;
            licenses = generated.licenses;
            freshMembers = true;
          } catch (error) { console.warn("Os dados atuais não puderam ser carregados.", error); }
        }
        if (freshMembers || freshConfig) saveSheetCache();
        membersLoading = false;
        directorySkeleton.hidden = true;
        memberDirectory.setAttribute("aria-busy", "false");
        standardDirectory.setAttribute("aria-busy", "false");
        const cachedTime = membersSavedAt ? new Date(membersSavedAt).toLocaleString("pt-BR") : "";
        showMainStatus(!freshMembers ? (cachedTime ? "Sem conexão com a planilha. Exibindo a cópia de " + cachedTime + "." : "Não foi possível carregar a listagem. Tente novamente.") : !freshConfig ? "Listagem atualizada. A configuração visual local foi mantida." : "", !freshMembers || !freshConfig);
        renderDirectories(true);
        setViewMode(viewMode, false);
      };
      mainRetry.addEventListener("click", loadMembersFromSheet);

      
      // Máquina do Tempo: mesma origem e formato de snapshots usados no Dashboard de Membros.
      const BACKUP_API_KEY = "AIzaSyBQhWdy4iyFCk9Lh89x8weSIyl0knXgA34";
      const BACKUP_SPREADSHEET_ID = "1to1D7P7YxxyxR743OqfQj-Xl7CguwWXCIhhNyxEgfxg";
      const BACKUP_MONTHS_CACHE_KEY = "profMemberDirectoryBackupMonthsV2";
      const BACKUP_SNAPSHOT_CACHE_KEY = "profMemberDirectoryBackupSnapshotV2";
      const backupSnapshotCache = new Map();
      const directoryPage = document.getElementById("directoryPage");
      const timeMachineToggle = document.getElementById("timeMachineToggle");
      const timeMachinePage = document.getElementById("timeMachinePage");
      const timeMachineClose = document.getElementById("timeMachineClose");
      const timeMachineMonth = document.getElementById("timeMachineMonth");
      const timeMachinePrevious = document.getElementById("timeMachinePrevious");
      const timeMachineNext = document.getElementById("timeMachineNext");
      const timeMachineDate = document.getElementById("timeMachineDate");
      const timeMachineSearch = document.getElementById("timeMachineSearch");
      const timeMachineRank = document.getElementById("timeMachineRank");
      const timeMachineIndicator = document.getElementById("timeMachineIndicator");
      const timeMachineBody = document.getElementById("timeMachineBody");
      let timeMachineSnapshots = [];
      let timeMachineSnapshotIndex = -1;
      let timeMachineMonthsLoaded = false;
      let timeMachineRequestId = 0;
      let timeMachineLastFocus = null;
      let timeMachineGeneration = 0;
      let timeMachineMonthsPromise = null;

      const requestBackupJsonp = endpoint => requestJsonp({
        prefix: "__backupCallback",
        timeoutMessage: "Tempo limite ao carregar o histórico.",
        errorMessage: "Não foi possível acessar o histórico.",
        url: callbackName => {
          const url = new URL(endpoint);
          url.searchParams.set("callback", callbackName);
          return url.href;
        },
        parse: payload => {
          if (payload?.error) throw new Error(payload.error.message || "A API de históricos retornou um erro.");
          return payload;
        }
      });
      const requestBackupGviz = tabName => requestJsonp({
        prefix: "__backupGvizCallback",
        timeoutMessage: "Tempo limite ao carregar o histórico alternativo.",
        errorMessage: "Não foi possível acessar o histórico alternativo.",
        url: callbackName => {
          const query = new URLSearchParams({ sheet: tabName, headers: "0", tqx: `responseHandler:${callbackName}` });
          return `https://docs.google.com/spreadsheets/d/${BACKUP_SPREADSHEET_ID}/gviz/tq?${query}`;
        },
        parse: payload => {
          const rows = payload?.table?.rows;
          if (!Array.isArray(rows)) throw new Error("O histórico alternativo não retornou dados válidos.");
          const values = rows.map(row => (row?.c || []).map(cell => cell?.f ?? cell?.v ?? ""));
          return { values };
        }
      });
      const requestBackupMonth = async tabName => {
        const endpoint = `https://sheets.googleapis.com/v4/spreadsheets/${BACKUP_SPREADSHEET_ID}/values/${encodeURIComponent(tabName)}?key=${BACKUP_API_KEY}`;
        try {
          return await requestBackupJsonp(endpoint);
        } catch (primaryError) {
          try {
            return await requestBackupGviz(tabName);
          } catch (fallbackError) {
            throw primaryError;
          }
        }
      };
      const fallbackBackupMonths = (amount = 6) => {
        const month = new Date();
        month.setDate(1);
        return Array.from({ length: amount }, (_, index) => {
          const candidate = new Date(month.getFullYear(), month.getMonth() - index, 1);
          return `${sheetMonths[candidate.getMonth()]} ${candidate.getFullYear()}`;
        });
      };
      const readCachedBackupMonths = () => {
        try {
          const cached = JSON.parse(localStorage.getItem(BACKUP_MONTHS_CACHE_KEY) || "null");
          return Array.isArray(cached?.tabs) && Date.now() - Number(cached.savedAt || 0) < SHEET_CACHE_MAX_AGE ? cached.tabs.filter(tab => parseBackupTabDate(tab) > 0) : [];
        } catch (error) {
          return [];
        }
      };
      const cacheBackupMonths = tabs => {
        try { localStorage.setItem(BACKUP_MONTHS_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), tabs })); }
        catch (error) { /* cache indisponível */ }
      };
      const readCachedBackupSnapshot = tabName => {
        const memoryCache = backupSnapshotCache.get(tabName);
        if (memoryCache && Date.now() - memoryCache.savedAt < 5 * 60 * 1000) return memoryCache.snapshots;
        try {
          const cached = JSON.parse(sessionStorage.getItem(BACKUP_SNAPSHOT_CACHE_KEY) || "null");
          if (cached?.tabName === tabName && Array.isArray(cached.snapshots) && Date.now() - Number(cached.savedAt || 0) < 5 * 60 * 1000) {
            backupSnapshotCache.set(tabName, { savedAt: cached.savedAt, snapshots: cached.snapshots });
            return cached.snapshots;
          }
        } catch (error) { /* cache indisponível */ }
        return null;
      };
      const cacheBackupSnapshot = (tabName, snapshots) => {
        backupSnapshotCache.set(tabName, { savedAt: Date.now(), snapshots });
        try {
          const serialized = JSON.stringify({ savedAt: Date.now(), tabName, snapshots });
          if (serialized.length < 2000000) sessionStorage.setItem(BACKUP_SNAPSHOT_CACHE_KEY, serialized);
        } catch (error) { /* snapshot grande demais para o cache */ }
      };

      const timeMachineSkeletonRank = windows => `<div class="rank is-loading" data-rank="${windows === 1 ? "leader" : windows === 3 ? "vice" : "council"}"><div class="windows">${emptyWindow("").repeat(windows)}</div></div>`;
      const timeMachineSkeleton = (title, message) => `
        <div class="time-machine-skeleton" role="status" aria-label="${escapeHtml(`${title}. ${message}`)}">
          ${timeMachineSkeletonRank(1)}
          ${timeMachineSkeletonRank(3)}
          ${timeMachineSkeletonRank(8)}
        </div>`;
      const timeMachineEmpty = (title, message, loading = false) => loading
        ? timeMachineSkeleton(title, message)
        : `<div class="time-machine-empty"><div><strong>${escapeHtml(title)}</strong>${escapeHtml(message)}</div></div>`;

      const parseBackupTabDate = tabName => {
        const monthIndex = { Jan: 0, Fev: 1, Mar: 2, Abr: 3, Mai: 4, Jun: 5, Jul: 6, Ago: 7, Set: 8, Out: 9, Nov: 10, Dez: 11 };
        const match = String(tabName).trim().match(/^(\S+)\s+(\d{4})$/);
        return match && monthIndex[match[1]] !== undefined
          ? new Date(Number(match[2]), monthIndex[match[1]], 1).getTime()
          : 0;
      };

      const parseBackupBlocks = rows => {
        const snapshots = [];
        let index = 0;
        while (index < rows.length) {
          if (String(rows[index]?.[0] || "").trim() !== "===BACKUP===") {
            index += 1;
            continue;
          }
          const snapshot = {
            dateStr: String(rows[index]?.[1] || "").trim(),
            timestamp: String(rows[index]?.[2] || "").trim(),
            configRows: [], memberRows: [], dadosRows: []
          };
          index += 1;
          let section = "";
          let complete = false;
          while (index < rows.length) {
            const marker = String(rows[index]?.[0] || "").trim();
            if (marker === "===FIM_BACKUP===") { index += 1; complete = true; break; }
            if (marker === "===BACKUP===") break;
            if (marker === "[GERADOR_CONFIG]") { section = "configRows"; index += 1; continue; }
            if (marker === "[GERADOR_MEMBROS]") { section = "memberRows"; index += 1; continue; }
            if (marker === "[DADOS]") { section = "dadosRows"; index += 1; continue; }
            if (section) snapshot[section].push(rows[index]);
            index += 1;
          }
          if (complete && parseDirectoryDate(snapshot.dateStr)) snapshots.push(snapshot);
        }
        return snapshots.sort((a, b) => dateStamp(parseDirectoryDate(a.dateStr)) - dateStamp(parseDirectoryDate(b.dateStr)) || a.timestamp.localeCompare(b.timestamp));
      };

      const formatBackupDate = value => {
        const date = parseDirectoryDate(value);
        if (!date) return String(value || "").trim();
        return `${String(date.day).padStart(2, "0")} ${sheetMonths[date.month]} ${date.year}`;
      };
      const backupBoolean = value => value === true || String(value).trim().toLowerCase() === "true";
      const backupCapacity = (configRows, title, fallback) => {
        const expected = sectionKeyForRole(title);
        for (const row of configRows || []) {
          for (const [label, value] of [[row?.[3], row?.[4]], [row?.[0], row?.[1]], [row?.[1], row?.[2]]]) {
            if (!expected || sectionKeyForRole(label) !== expected) continue;
            const parsed = Number.parseInt(value, 10);
            if (Number.isFinite(parsed) && parsed >= 0) return parsed;
          }
        }
        return fallback;
      };

      const backupGraduation = (entryValue, snapshotDate) => {
        return graduationAt(parseDirectoryDate(entryValue), parseDirectoryDate(snapshotDate));
      };

      const backupRowsToDirectories = snapshot => {
        const departments = new Map();
        (snapshot.dadosRows || []).forEach(row => {
          const name = String(row?.[1] || "").trim();
          if (!name) return;
          departments.set(normalized(name), ["DA", "CDC", "SPP"].flatMap((code, index) => departmentTagsFromValue(row?.[index + 10], code)));
        });

        const generatedSections = sectionDefinitions.map(section => ({
          ...section,
          capacity: backupCapacity(snapshot.configRows, section.title, siteConfig.capacities[section.key] ?? section.capacity),
          members: []
        }));
        const generatedLicenses = [];

        (snapshot.memberRows || []).forEach(row => {
          const role = String(row?.[0] || "").trim();
          const name = String(row?.[1] || "").trim();
          const key = sectionKeyForRole(role);
          if (!role || !name || !key) return;

          const entry = String(row?.[2] || "").trim();
          const promoted = String(row?.[3] || "").trim();
          const licenseStart = String(row?.[5] || "").trim();
          const licenseReturn = String(row?.[7] || "").trim();
          const returned = backupBoolean(row?.[8]);
          const onLeave = !returned && activeLicenseAt(parseDirectoryDate(licenseStart), parseDirectoryDate(licenseReturn), parseDirectoryDate(snapshot.dateStr));
          const pendingGraduation = backupBoolean(row?.[4]) && (key === "coordinator" || key === "professor");
          const tags = [];
          if (onLeave) tags.push("L");
          if (returned) tags.push("RL");
          if (backupBoolean(row?.[9])) tags.push("PA");
          if (pendingGraduation) tags.push("G");
          const directDepartments = ["DA", "CDC", "SPP"].flatMap((code, index) => departmentTagsFromValue(row?.[index + 10], code));
          const departmentRoles = directDepartments.length ? directDepartments : departments.get(normalized(name)) || [];
          if (departmentRoles.length) tags.push(departmentRoles.join(" | "));

          const member = {
            name,
            start: formatBackupDate(entry),
            promoted: formatBackupDate(promoted),
            tags
          };
          if (pendingGraduation) {
            const graduationStart = key === "coordinator" && parseDirectoryDate(promoted) ? promoted : entry;
            member.graduation = backupGraduation(graduationStart, snapshot.dateStr);
          }
          if (key === "council") {
            member.icon = councilIconForRole(role);
            member.councilRole = role;
            member.councilName = councilNameForSort(role);
          }
          generatedSections.find(section => section.key === key)?.members.push(member);
          if (onLeave) generatedLicenses.push([role, name, entry, promoted, licenseStart, licenseReturn]);
        });

        sortDirectorySections(generatedSections);
        generatedSections.forEach(section => {
          section.count = `${String(section.members.length).padStart(2, "0")}/${String(section.capacity).padStart(2, "0")}`;
          delete section.key;
          delete section.capacity;
        });
        return { sections: generatedSections, licenses: generatedLicenses };
      };

      const updateTimeMachineNavigation = () => {
        const hasSnapshot = timeMachineSnapshotIndex >= 0 && timeMachineSnapshots.length > 0;
        timeMachineDate.textContent = hasSnapshot ? timeMachineSnapshots[timeMachineSnapshotIndex].dateStr : "—";
        timeMachinePrevious.disabled = !hasSnapshot || timeMachineSnapshotIndex <= 0;
        timeMachineNext.disabled = !hasSnapshot || timeMachineSnapshotIndex >= timeMachineSnapshots.length - 1;
      };

      const filterTimeMachine = () => {
        const term = normalized(timeMachineSearch.value.trim());
        const selectedRank = timeMachineRank.value;
        const selectedIndicator = timeMachineIndicator.value;
        timeMachineBody.classList.toggle("is-filtered", Boolean(term || selectedIndicator));
        let visibleTotal = 0;
        timeMachineBody.querySelectorAll("[data-section]").forEach(section => {
          const rankMatches = !selectedRank || section.dataset.rank === selectedRank;
          let visibleInSection = 0;
          section.querySelectorAll("[data-member]").forEach(member => {
            const visible = rankMatches && matchesIndicator(member, selectedIndicator) && (!term || member.dataset.member.includes(term));
            member.hidden = !visible;
            if (visible) visibleInSection += 1;
          });
          section.hidden = visibleInSection === 0;
          visibleTotal += visibleInSection;
        });
        const noResults = document.getElementById("timeMachineNoResults");
        if (noResults) noResults.hidden = visibleTotal > 0;
        sendHeight();
      };

      const renderTimeMachineSnapshot = () => {
        if (timeMachineSnapshotIndex < 0) return;
        const snapshot = timeMachineSnapshots[timeMachineSnapshotIndex];
        const generated = backupRowsToDirectories(snapshot);
        const licenseHtml = renderLicenseGroups(generated.licenses, formatBackupDate);

        timeMachineBody.innerHTML = `
          <div class="time-machine-status">Backup de ${escapeHtml(snapshot.dateStr)} · ${timeMachineSnapshotIndex + 1} de ${timeMachineSnapshots.length} neste mês</div>
          <div id="timeMachineDirectory">${generated.sections.map(renderSection).join("")}</div>
          <p id="timeMachineNoResults" class="empty-state" hidden>Nenhum membro encontrado neste backup.</p>
          <div class="ground"><div class="utilities time-machine-license"><details class="utility-spoiler"><summary><span class="summary-leading-icon" aria-hidden="true">${tablerIcon("calendar-time")}</span>Em licença, ${escapeHtml(snapshot.dateStr)} <span class="summary-icon" aria-hidden="true">${tablerIcon("chevron-down")}</span></summary><div class="details-content license-list">${licenseHtml}</div></details></div>${entrance}</div>`;
        timeMachineBody.scrollTop = 0;
        revealDirectory(timeMachineBody);
        animatePanel(timeMachineBody);
        updateTimeMachineNavigation();
        filterTimeMachine();
        sendHeight(true);
      };

      const navigateTimeMachine = direction => {
        const nextIndex = timeMachineSnapshotIndex + direction;
        if (nextIndex < 0 || nextIndex >= timeMachineSnapshots.length) return;
        timeMachineSnapshotIndex = nextIndex;
        renderTimeMachineSnapshot();
      };

      const changeTimeMachineMonth = async tabName => {
        const requestId = ++timeMachineRequestId;
        timeMachineSnapshots = [];
        timeMachineSnapshotIndex = -1;
        updateTimeMachineNavigation();
        if (!tabName) {
          timeMachineBody.innerHTML = timeMachineEmpty("Selecione um mês", "Escolha um período para consultar a listagem antiga.");
          sendHeight(true);
          return;
        }
        timeMachineBody.setAttribute("aria-busy", "true");
        timeMachineBody.innerHTML = timeMachineEmpty("Carregando backups", "Consultando " + tabName + "...", true);
        try {
          const cachedSnapshots = readCachedBackupSnapshot(tabName);
          const snapshots = cachedSnapshots?.length ? cachedSnapshots : parseBackupBlocks((await requestBackupMonth(tabName)).values || []);
          if (requestId !== timeMachineRequestId || timeMachinePage.hidden) return;
          timeMachineSnapshots = snapshots;
          if (!snapshots.length) timeMachineBody.innerHTML = timeMachineEmpty("Nenhum backup encontrado", "O período " + tabName + " não contém backups completos.");
          else {
            cacheBackupSnapshot(tabName, snapshots);
            timeMachineSnapshotIndex = snapshots.length - 1;
            renderTimeMachineSnapshot();
          }
        } catch (error) {
          if (requestId !== timeMachineRequestId || timeMachinePage.hidden) return;
          timeMachineBody.innerHTML = timeMachineEmpty("Não foi possível carregar", "Verifique sua conexão e tente novamente.") + '<button class="backup-retry" type="button" data-retry-backup>Tentar novamente</button>';
        } finally {
          if (requestId === timeMachineRequestId) {
            timeMachineBody.setAttribute("aria-busy", "false");
            updateTimeMachineNavigation();
            sendHeight(true);
          }
        }
      };
      const loadTimeMachineMonths = () => {
        if (timeMachineMonthsLoaded) {
          if (timeMachineSnapshotIndex < 0) return changeTimeMachineMonth(timeMachineMonth.value);
          return Promise.resolve();
        }
        if (timeMachineMonthsPromise) return timeMachineMonthsPromise;
        const generation = timeMachineGeneration;
        timeMachineBody.innerHTML = timeMachineEmpty("Carregando períodos", "Consultando os meses disponíveis...", true);
        timeMachineMonthsPromise = (async () => {
          let tabs;
          try {
            const endpoint = "https://sheets.googleapis.com/v4/spreadsheets/" + BACKUP_SPREADSHEET_ID + "?fields=sheets.properties.title&key=" + BACKUP_API_KEY;
            const payload = await requestBackupJsonp(endpoint);
            tabs = (payload.sheets || []).map(sheet => sheet.properties?.title).filter(title => parseBackupTabDate(title) > 0);
            cacheBackupMonths(tabs);
          } catch (error) {
            tabs = readCachedBackupMonths();
            if (!tabs.length) tabs = fallbackBackupMonths();
          }
          if (generation !== timeMachineGeneration || timeMachinePage.hidden) return;
          tabs = [...new Set(tabs)].sort((a, b) => parseBackupTabDate(b) - parseBackupTabDate(a));
          timeMachineMonth.innerHTML = '<option value="">Selecione o mês...</option>';
          tabs.forEach(tab => timeMachineMonth.add(new Option(tab, tab)));
          timeMachineMonthsLoaded = tabs.length > 0;
          if (tabs.length) { timeMachineMonth.value = tabs[0]; await changeTimeMachineMonth(tabs[0]); }
          else timeMachineBody.innerHTML = timeMachineEmpty("Nenhum período disponível", "Ainda não há backups mensais disponíveis.");
        })().finally(() => { if (generation === timeMachineGeneration) { timeMachineMonthsPromise = null; sendHeight(true); } });
        return timeMachineMonthsPromise;
      };
      timeMachineBody.addEventListener("click", event => {
        if (event.target instanceof Element && event.target.closest("[data-retry-backup]")) changeTimeMachineMonth(timeMachineMonth.value);
      });

      
      const openTimeMachine = () => {
        closeFilterMenus();
        timeMachineLastFocus = document.activeElement;
        directoryPage.hidden = true;
        timeMachinePage.hidden = false;
        animatePanel(timeMachinePage.querySelector(".content-frame"));
        timeMachineClose.focus();
        loadTimeMachineMonths();
        window.scrollTo({ top: 0, behavior: motionPreference.matches ? "auto" : "smooth" });
        sendHeight(true);
      };
      const closeTimeMachine = () => {
        if (timeMachinePage.hidden) return;
        closeFilterMenus();
        timeMachineGeneration += 1;
        timeMachineRequestId += 1;
        timeMachineMonthsPromise = null;
        timeMachineBody.setAttribute("aria-busy", "false");
        timeMachinePage.hidden = true;
        directoryPage.hidden = false;
        animatePanel(directoryPage.querySelector(".content-frame"));
        if (timeMachineLastFocus instanceof HTMLElement) timeMachineLastFocus.focus();
        window.scrollTo({ top: 0, behavior: motionPreference.matches ? "auto" : "smooth" });
        sendHeight(true);
      };

      timeMachineToggle.addEventListener("click", openTimeMachine);
      timeMachineClose.addEventListener("click", closeTimeMachine);
      timeMachineMonth.addEventListener("change", event => changeTimeMachineMonth(event.target.value));
      timeMachinePrevious.addEventListener("click", () => navigateTimeMachine(-1));
      timeMachineNext.addEventListener("click", () => navigateTimeMachine(1));
      timeMachineSearch.addEventListener("input", filterTimeMachine);
      timeMachineRank.addEventListener("change", filterTimeMachine);
      timeMachineIndicator.addEventListener("change", filterTimeMachine);
      document.addEventListener("keydown", event => {
        if (timeMachinePage.hidden) return;
        if (event.key === "Escape") {
          if (event.target === timeMachineSearch && timeMachineSearch.value) { timeMachineSearch.value = ""; filterTimeMachine(); }
          else closeTimeMachine();
          event.preventDefault();
          return;
        }
        if (event.target instanceof Element && event.target.closest('input, select, button, a, textarea, [contenteditable="true"]')) return;
        if (event.key === "ArrowLeft") { event.preventDefault(); navigateTimeMachine(-1); }
        if (event.key === "ArrowRight") { event.preventDefault(); navigateTimeMachine(1); }
      });

      viewModeToggle.addEventListener("click", () => {
        setViewMode(viewMode === "modern" ? "standard" : "modern");
      });

      searchInput.addEventListener("input", filterMembers);
      searchInput.addEventListener("search", filterMembers);
      rankFilter.addEventListener("change", () => {
        filterMembers();
        animatePanel(viewMode === "standard" ? standardDirectory : memberDirectory);
      });
      indicatorFilter.addEventListener("change", filterMembers);
      searchInput.addEventListener("keydown", event => {
        if (event.key !== "Escape" || !searchInput.value) return;
        event.preventDefault();
        searchInput.value = "";
        filterMembers();
      });
      clearSearch.addEventListener("click", () => {
        searchInput.value = "";
        filterMembers();
        searchInput.focus();
      });

      const iframeContentRoot = document.querySelector(".page-wrap");
      const iframeParentOrigin = (() => {
        try { return document.referrer ? new URL(document.referrer).origin : "*"; }
        catch (error) { return "*"; }
      })();
      let lastHeight = 0;
      let resizeFrame = 0;
      function sendHeight(force = false) {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() => {
          const height = Math.ceil(Math.max(
            iframeContentRoot?.scrollHeight || 0,
            iframeContentRoot?.getBoundingClientRect().height || 0
          ));
          if (!force && height === lastHeight) return;
          lastHeight = height;
          if (window.parent !== window) {
            window.parent.postMessage({ type: "forum-iframe-resize", frameHeight: height, height }, iframeParentOrigin);
          }
        });
      }

      document.addEventListener("toggle", event => { if (event.target instanceof HTMLDetailsElement) sendHeight(); }, true);
      window.addEventListener("load", () => sendHeight(true));
      window.addEventListener("resize", () => sendHeight());
      window.addEventListener("message", event => {
        if (event.source !== window.parent || event.data?.type !== "forum-iframe-measure") return;
        if (iframeParentOrigin !== "*" && event.origin !== iframeParentOrigin) return;
        sendHeight(true);
      });
      if ("ResizeObserver" in window) new ResizeObserver(() => sendHeight()).observe(iframeContentRoot || document.body);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => sendHeight(true));
      const handleImageError = image => {
        if (image.classList.contains("avatar-full") && !image.dataset.fallbackAttempted) {
          image.dataset.fallbackAttempted = "true";
          try {
            const failed = new URL(image.src);
            const source = new URL(failed.searchParams.get("url") || "");
            if (failed.hostname === "wsrv.nl" && source.protocol === "https:" && source.hostname === "www.habbo.com.br" && source.pathname === "/habbo-imaging/avatarimage") {
              image.src = refreshAvatarUrl(source.href);
              return;
            }
          } catch (error) { /* use the unavailable-image state below */ }
        }
        if (image.matches(".avatar-full, .member-avatar")) image.classList.add("is-unavailable");
        if (image.parentElement?.classList.contains("hero")) {
          let fallback = image.parentElement.querySelector(".hero-fallback");
          if (!fallback) {
            fallback = document.createElement("div");
            fallback.className = "hero-fallback";
            fallback.innerHTML = `${tablerIcon("chalkboard")}<span>Companhia dos Professores</span>`;
            image.parentElement.appendChild(fallback);
          }
          image.hidden = true;
          fallback.hidden = false;
          sendHeight(true);
        }
      };
      document.addEventListener("load", event => {
        if (!(event.target instanceof HTMLImageElement)) return;
        event.target.classList.remove("is-unavailable");
        if (event.target.parentElement?.classList.contains("hero")) {
          event.target.hidden = false;
          const fallback = event.target.parentElement.querySelector(".hero-fallback");
          if (fallback) fallback.hidden = true;
        }
        sendHeight(true);
      }, true);
      document.addEventListener("error", event => {
        if (event.target instanceof HTMLImageElement) handleImageError(event.target);
      }, true);
      document.querySelectorAll(".hero img").forEach(image => { if (image.complete && !image.naturalWidth) handleImageError(image); });
            // Native selects remain the source of truth; the custom controls handle presentation.
      const filterMenus = new Map();
      const filterOptionIcons = {
        leader: "crown", vice: "star", council: "users-group", intern: "user-plus",
        graduate: "school", coordinator: "hierarchy-3", professor: "chalkboard",
        L: "calendar-pause", RL: "calendar-check", G: "school", overdue: "alert-triangle", PA: "file-check"
      };
      const filterSubgroupColors = { DA: "#8836BF", SPP: "#180e23f5", CDC: "#4a3172" };
      const closeFilterMenus = except => filterMenus.forEach(control => { if (control !== except) control.close(); });
      const createFilterMenu = select => {
        const wrapper = select.closest(".rank-filter-wrap");
        if (!wrapper) return;
        const trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "custom-select-trigger";
        trigger.setAttribute("role", "combobox");
        trigger.setAttribute("aria-haspopup", "listbox");
        trigger.setAttribute("aria-expanded", "false");
        trigger.setAttribute("aria-label", select.getAttribute("aria-label") || "Selecionar filtro");
        const label = document.createElement("span");
        label.className = "custom-select-label";
        trigger.append(label);
        if (select.id === "siteFont") { trigger.classList.add("view-mode-toggle", "font-toggle"); label.classList.add("sr-only"); trigger.insertAdjacentHTML("afterbegin", tablerIcon("typography")); }
        const menu = document.createElement("div");
        menu.id = select.id + "Menu";
        menu.className = "filter-menu";
        menu.hidden = true;
        menu.setAttribute("role", "listbox");
        menu.setAttribute("aria-label", select.getAttribute("aria-label") || "Opções do filtro");
        trigger.setAttribute("aria-controls", menu.id);
        wrapper.append(trigger);
        document.body.append(menu);
        wrapper.classList.add("select-enhanced");
        select.setAttribute("aria-hidden", "true");
        select.tabIndex = -1;
        let entries = [], activeIndex = -1, typeahead = "", lastTypedAt = 0;
        const isOpen = () => !menu.hidden;
        const position = () => {
          if (!isOpen()) return;
          const anchor = trigger.getBoundingClientRect();
          const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
          const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
          const width = Math.min(Math.max(anchor.width, 245), Math.max(120, viewportWidth - 16));
          menu.style.width = width + "px";
          menu.style.left = Math.max(8, Math.min(anchor.left, viewportWidth - width - 8)) + "px";
          const below = viewportHeight - anchor.bottom - 16;
          const above = anchor.top - 16;
          const openAbove = below < 170 && above > below;
          const space = Math.max(80, openAbove ? above : below);
          menu.style.maxHeight = Math.min(340, space) + "px";
          const height = Math.min(menu.scrollHeight, Math.min(340, space));
          menu.style.top = Math.max(8, openAbove ? anchor.top - height - 8 : Math.min(anchor.bottom + 8, viewportHeight - height - 8)) + "px";
        };
        const setActive = (index, scroll = false) => {
          if (!entries.length) return;
          activeIndex = (index + entries.length) % entries.length;
          entries.forEach((entry, i) => entry.element.classList.toggle("is-active", i === activeIndex));
          if (isOpen()) trigger.setAttribute("aria-activedescendant", entries[activeIndex].element.id);
          if (scroll) entries[activeIndex].element.scrollIntoView?.({ block: "nearest" });
        };
        const close = () => {
          menu.hidden = true;
          wrapper.classList.remove("is-open");
          trigger.setAttribute("aria-expanded", "false");
          trigger.removeAttribute("aria-activedescendant");
          typeahead = "";
        };
        const commit = entry => {
          select.value = entry.option.value;
          select.dispatchEvent(new Event("change", { bubbles: true }));
          close();
          trigger.focus({ preventScroll: true });
        };
        const refresh = () => {
          label.textContent = select.selectedOptions[0]?.textContent || select.options[0]?.textContent || "Selecione...";
          if (select.classList.contains("indicator-filter") && !select.value) label.textContent = "Status ou subgrupo";
          trigger.title = select.id === "siteFont" ? "Fonte do site: " + label.textContent : select.selectedOptions[0]?.textContent || label.textContent;
          trigger.disabled = select.disabled;
          wrapper.classList.toggle("has-selection", Boolean(select.value));
          menu.replaceChildren();
          entries = [];
          let optionIndex = 0;
          const addOption = (option, parent, groupDisabled = false) => {
            const item = document.createElement("div");
            item.className = "filter-option";
            item.id = select.id + "Option" + optionIndex++;
            item.setAttribute("role", "option");
            const selected = option.selected;
            item.setAttribute("aria-selected", String(selected));
            item.classList.toggle("is-selected", selected);
            const disabled = option.disabled || groupDisabled;
            if (disabled) { item.classList.add("is-disabled"); item.setAttribute("aria-disabled", "true"); }
            const leading = document.createElement("span");
            leading.className = "filter-option-icon";
            leading.setAttribute("aria-hidden", "true");
            if (filterSubgroupColors[option.value]) {
              const dot = document.createElement("span");
              dot.className = "filter-option-dot";
              dot.style.backgroundColor = filterSubgroupColors[option.value];
              leading.append(dot);
            } else leading.innerHTML = tablerIcon(filterOptionIcons[option.value] || (select.id === "siteFont" ? "typography" : select.id === "timeMachineMonth" ? "calendar-month" : "adjustments-horizontal"));
            const text = document.createElement("span");
            text.className = "filter-option-text";
            text.textContent = option.textContent;
            if (select.id === "siteFont") text.style.fontFamily = `"${option.value}", Arial, sans-serif`;
            const tick = document.createElement("span");
            tick.className = "filter-option-check";
            tick.setAttribute("aria-hidden", "true");
            tick.innerHTML = selected ? tablerIcon("check") : "";
            item.append(leading, text, tick);
            parent.append(item);
            if (!disabled) {
              const index = entries.length;
              const entry = { option, element: item };
              entries.push(entry);
              item.addEventListener("pointermove", () => setActive(index));
              item.addEventListener("mousedown", event => event.preventDefault());
              item.addEventListener("click", () => commit(entry));
            }
          };
          Array.from(select.children).forEach(child => {
            if (child.tagName === "OPTGROUP") {
              const group = document.createElement("div");
              group.className = "filter-option-group";
              group.setAttribute("role", "group");
              group.setAttribute("aria-label", child.label);
              const heading = document.createElement("div");
              heading.className = "filter-option-heading";
              heading.setAttribute("aria-hidden", "true");
              heading.textContent = child.label;
              group.append(heading);
              Array.from(child.children).forEach(option => addOption(option, group, child.disabled));
              menu.append(group);
            } else if (child.tagName === "OPTION") addOption(child, menu);
          });
          activeIndex = Math.max(0, entries.findIndex(entry => entry.option.selected));
          if (isOpen()) { setActive(activeIndex); position(); }
        };
        const control = { close, refresh, position };
        filterMenus.set(select, control);
        const open = () => {
          closeFilterMenus(control);
          refresh();
          menu.hidden = false;
          wrapper.classList.add("is-open");
          trigger.setAttribute("aria-expanded", "true");
          position();
          setActive(activeIndex, true);
        };
        trigger.addEventListener("click", () => { if (isOpen()) close(); else open(); });
        trigger.addEventListener("keydown", event => {
          if (event.key === "Tab") { close(); return; }
          if (event.key === "Escape") {
            if (isOpen()) { event.preventDefault(); event.stopPropagation(); close(); }
            return;
          }
          if (["ArrowDown", "ArrowUp", "Home", "End", "Enter", " "].includes(event.key)) {
            event.preventDefault();
            event.stopPropagation();
            if (!isOpen()) { open(); if (event.key === "Home") setActive(0, true); if (event.key === "End") setActive(entries.length - 1, true); return; }
            if (event.key === "ArrowDown") setActive(activeIndex + 1, true);
            else if (event.key === "ArrowUp") setActive(activeIndex - 1, true);
            else if (event.key === "Home") setActive(0, true);
            else if (event.key === "End") setActive(entries.length - 1, true);
            else if (entries[activeIndex]) commit(entries[activeIndex]);
            return;
          }
          if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
            event.preventDefault();
            event.stopPropagation();
            if (!isOpen()) open();
            const now = Date.now();
            typeahead = now - lastTypedAt > 700 ? event.key : typeahead + event.key;
            lastTypedAt = now;
            const index = entries.findIndex(entry => normalized(entry.option.textContent).startsWith(normalized(typeahead)));
            if (index >= 0) setActive(index, true);
          }
        });
        select.addEventListener("change", refresh);
        new MutationObserver(refresh).observe(select, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled", "label", "value", "selected"] });
        refresh();
      };
      const themeToggle = document.getElementById("themeToggle");
      const SITE_THEME_KEY = "profDirectoryThemeV1";
      const applySiteTheme = (theme, persist = true) => {
        const dark = theme === "dark";
        const selected = dark ? "dark" : "light";
        document.documentElement.dataset.theme = selected;
        themeToggle.setAttribute("aria-pressed", String(dark));
        themeToggle.setAttribute("aria-label", dark ? "Ativar modo claro" : "Ativar modo escuro");
        themeToggle.title = dark ? "Ativar modo claro" : "Ativar modo escuro";
        themeToggle.querySelector(".ti").className = dark ? "ti ti-sun" : "ti ti-moon";
        if (persist) { try { localStorage.setItem(SITE_THEME_KEY, selected); } catch (error) {} }
        sendHeight(true);
      };
      let savedSiteTheme = "light";
      try { savedSiteTheme = localStorage.getItem(SITE_THEME_KEY) || "light"; } catch (error) {}
      applySiteTheme(savedSiteTheme, false);
      themeToggle.addEventListener("click", () => applySiteTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));
      const siteFontSelect = document.getElementById("siteFont");
      const SITE_FONTS = ["Poppins", "Space Grotesk", "Montserrat"];
      const SITE_FONT_KEY = "profDirectoryFontV1";
      const applySiteFont = (font, persist = true) => {
        const selected = SITE_FONTS.includes(font) ? font : "Poppins";
        document.documentElement.style.setProperty("--site-font", '"' + selected + '", Arial, Helvetica, sans-serif');
        document.documentElement.dataset.siteFont = selected;
        siteFontSelect.value = selected;
        filterMenus.get(siteFontSelect)?.refresh();
        if (persist) { try { localStorage.setItem(SITE_FONT_KEY, selected); } catch (error) { /* local preference unavailable */ } }
        sendHeight(true);
        if (document.fonts?.load) document.fonts.load('13px "' + selected + '"').then(() => sendHeight(true)).catch(() => {});
      };
      let savedSiteFont = "Poppins";
      try { savedSiteFont = localStorage.getItem(SITE_FONT_KEY) || "Poppins"; } catch (error) {}
      applySiteFont(savedSiteFont, !SITE_FONTS.includes(savedSiteFont));
      siteFontSelect.addEventListener("change", () => applySiteFont(siteFontSelect.value));
      document.querySelectorAll(".directory-controls select.rank-filter").forEach(createFilterMenu);
      createFilterMenu(siteFontSelect);
      document.addEventListener("pointerdown", event => {
        if (!(event.target instanceof Element)) return;
        if (!event.target.closest(".rank-filter-wrap, .filter-menu")) closeFilterMenus();
      });
      window.addEventListener("resize", () => filterMenus.forEach(control => control.position()));
      window.addEventListener("scroll", () => filterMenus.forEach(control => control.position()), true);

      let savedViewMode = "modern";
      try { savedViewMode = localStorage.getItem("memberDirectoryView") || "modern"; } catch (error) { /* armazenamento indisponível */ }
      setViewMode(savedViewMode, false);
      loadMembersFromSheet();
      let lastDirectoryDay = dateStamp(todayParts());
      const refreshDateDependentState = () => {
        const currentDay = dateStamp(todayParts());
        if (currentDay === lastDirectoryDay || !currentSheetRows) return;
        lastDirectoryDay = currentDay;
        const generated = sheetRowsToDirectories(currentSheetRows);
        sections = generated.sections;
        licenses = generated.licenses;
        renderDirectories(true);
      };
      window.setInterval(refreshDateDependentState, 60000);
      document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshDateDependentState(); });
      sendHeight(true);
    })();
