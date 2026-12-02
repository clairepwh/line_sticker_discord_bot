
export default {
    async fetch(request, env) {
        const url = new URL(request.url);

        if (request.method !== "GET" || url.pathname !== "/search") {
            return new Response("Not found", { status: 404 });
        }

        if (!env.SEARCH_KEY || request.headers.get("X-Search-Key") !== env.SEARCH_KEY) {
            return new Response("Unauthorized", { status: 401 });
        }

        const keyword = (url.searchParams.get("query") || "").trim();
        const offset = Number(url.searchParams.get("offset") || "0");

        if (!keyword || keyword.length > 60 ||
            !Number.isSafeInteger(offset) || offset < 0 ||
            offset > 3600 || offset % 36 !== 0) {
            return new Response("Invalid parameters", { status: 400 });
        }

        const target = new URL("https://store.line.me/api/search/sticker");
        target.searchParams.set("category", "sticker");
        target.searchParams.set("type", "ALL");
        target.searchParams.set("offset", String(offset));
        target.searchParams.set("limit", "36");
        target.searchParams.set("includeFacets", "true");
        target.searchParams.set("query", keyword);

        try {
            const response = await fetch(target, {
                headers: {
                    "Accept-Language": "zh-TW,zh-Hant;q=0.9,en;q=0.8"
                }
            });

            if (!response.ok) {
                return new Response("LINE search failed", { status: 502 });
            }

            const data = await response.json();

            return Response.json({
                totalCount: data.totalCount,
                items: (data.items || []).map(item => ({
                    id: item.id,
                    title: item.title,
                    cover: item.listIcon?.src || ""
                }))
            }, {
                headers: { "Cache-Control": "no-store" }
            });
        } catch {
            return new Response("Search failed", { status: 502 });
        }
    }
};
