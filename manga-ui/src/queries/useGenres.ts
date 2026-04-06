import { useQuery } from "@tanstack/react-query"
import { api } from "../lib/api"

export function useGenres() {
    return useQuery({
        queryKey: ["genres"],
        queryFn: api.getGenres
    })
}