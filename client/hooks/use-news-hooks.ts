import { keepPreviousData, useQuery } from "@tanstack/react-query";
import qs from "query-string";

async function fetchNews(params: Record<string, unknown>): Promise<IncidentResponse> {
    const query = qs.stringify(params, { skipNull: true, skipEmptyString: true });
    const res = await fetch(`${process.env.NEXT_PUBLIC_URL}news?${query}`);
    if (!res.ok)
throw new Error("Failed to fetch news");
    return res.json();
}

export function useNewsQuery(params: {
    page?: number;
    limit?: number;
    party?: string;
    date?: string;
    search?: string;
    location?: string;
    victimCountMin?: number;
    victimCountMax?: number;
}) {
    return useQuery<IncidentResponse>({
        queryKey: ["news", params],
        queryFn: () => fetchNews(params),
        placeholderData: keepPreviousData,
    });
}
