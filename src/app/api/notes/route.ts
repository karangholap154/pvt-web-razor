import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/utils/supabaseServer";
import { getBranchFilterValues } from "@/utils/constants";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const source = searchParams.get("source"); // "official" | "community" | "all"
    const university = searchParams.get("university");
    const branch = searchParams.get("branch");
    const semester = searchParams.get("semester");
    const search = searchParams.get("q");
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "60", 10);

    const supabase = await createSupabaseServerClient();

    // 1. Fetch metadata (lightweight branch/semester note summaries for folder tree & counts)
    let allNotesMeta: {
      id: string;
      title: string;
      branch: string;
      semester: string;
      university?: string;
      subject?: string;
      resource_type?: string;
    }[] | null = null;

    try {
      const { data: rpcMeta, error: rpcError } = await supabase.rpc("get_catalog_folder_meta", {
        p_university: university && university !== "All universities" ? university : null,
        p_source: source || "all",
      });

      if (!rpcError && rpcMeta) {
        allNotesMeta = rpcMeta.map((m) => ({
          id: m.id,
          title: m.title,
          branch: m.branch,
          semester: m.semester,
          university: m.university || undefined,
          subject: m.subject || undefined,
          resource_type: m.resource_type || undefined,
        }));
      }
    } catch {
      // Fall through to query fallback
    }

    if (!allNotesMeta) {
      let metaQuery = supabase.from("notes").select("id, title, branch, semester, university, subject, resource_type");
      if (university && university !== "All universities") {
        metaQuery = metaQuery.eq("university", university);
      }
      if (source === "official") {
        metaQuery = metaQuery.or("resource_type.eq.official_subject,and(is_community_contributed.is.null,resource_type.is.null),and(is_community_contributed.eq.false,resource_type.is.null)");
      } else if (source === "community") {
        metaQuery = metaQuery.or("resource_type.neq.official_subject,is_community_contributed.eq.true");
      }
      const { data: fallbackMeta } = await metaQuery;
      allNotesMeta = (fallbackMeta || []).map((m) => ({
        id: m.id,
        title: m.title,
        branch: m.branch,
        semester: m.semester,
        university: m.university || undefined,
        subject: m.subject || undefined,
        resource_type: m.resource_type || undefined,
      }));
    }

    // 2. Build filtered notes query with relational contributor join
    let query = supabase
      .from("notes")
      .select("id, title, branch, semester, download_url, video_url, price, university, subject, resource_type, coverage_scope, contributor_id, is_community_contributed, syllabus_pattern, users:contributor_id(username, full_name)", { count: "exact" });

    if (source === "official") {
      query = query.or("resource_type.eq.official_subject,and(is_community_contributed.is.null,resource_type.is.null),and(is_community_contributed.eq.false,resource_type.is.null)");
    } else if (source === "community") {
      query = query.or("resource_type.neq.official_subject,is_community_contributed.eq.true");
    }

    if (university && university !== "All universities") {
      query = query.eq("university", university);
    }

    if (branch && branch !== "All branches") {
      const matchBranches = getBranchFilterValues(branch);
      if (matchBranches.length === 1) {
        query = query.eq("branch", matchBranches[0]);
      } else {
        query = query.in("branch", matchBranches);
      }
    }

    if (semester && semester !== "All semesters") {
      query = query.eq("semester", semester);
    }

    if (search && search.trim() !== "") {
      const sanitizedSearch = search.trim().replace(/[%_]/g, "\\$&");
      query = query.ilike("title", `%${sanitizedSearch}%`);
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data: notes, count, error } = await query
      .order("title", { ascending: true })
      .range(from, to);

    if (error) {
      console.error("Notes API database error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const rawNotes = notes || [];
    const enrichedNotes = rawNotes.map((item) => {
      const userProfile = Array.isArray(item.users) ? item.users[0] : item.users;
      return {
        id: item.id,
        title: item.title,
        branch: item.branch,
        semester: item.semester,
        subject: item.subject || item.title,
        resource_type: item.resource_type || (item.is_community_contributed ? "supplementary_guide" : "official_subject"),
        coverage_scope: item.coverage_scope || null,
        video_url: item.video_url,
        price: item.price,
        university: item.university,
        is_community_contributed: item.is_community_contributed,
        contributor_id: item.contributor_id,
        syllabus_pattern: item.syllabus_pattern || null,
        // Omit raw storage URL for paid resources in public API responses
        download_url: item.price && Number(item.price) > 0 ? null : item.download_url,
        contributor_username: userProfile?.username ?? null,
        contributor_name: userProfile?.full_name ?? null,
      };
    });

    return NextResponse.json(
      {
        notes: enrichedNotes,
        total: count || 0,
        page,
        totalPages: count ? Math.ceil(count / limit) : 0,
        meta: allNotesMeta || [],
      },
      {
        headers: {
          "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (error) {
    console.error("Notes GET endpoint exception:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
