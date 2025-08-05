"use client";
import type { ViewState } from "react-map-gl/mapbox";
import React, { useMemo, useState } from "react";
import Map, { Marker } from "react-map-gl/mapbox";
import { useDebounce } from "use-debounce";
import MapSkeleton from "@/app/loading";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useNewsQuery } from "@/hooks/use-news-hooks";
import "mapbox-gl/dist/mapbox-gl.css";

export default function PoliticalViolenceMap() {
  const [viewport, setViewport] = useState<Partial<ViewState>>({
    longitude: 90.3563,
    latitude: 23.8103,
    zoom: 6.5,
  });
  const [filters, setFilters] = useState({
    search: "",
    location: "all",
    victimCountMin: "",
    victimCountMax: "",
    date: "all",
    party: "all",
  });
  const [debouncedSearch] = useDebounce(filters.search, 500);
  const [page, setPage] = useState(1);
  const [selectedIncident, setSelectedIncident] = useState<DataEntity | null>(
    null,
  );
  const { data, isLoading } = useNewsQuery({
    page,
    limit: 10,
    search: debouncedSearch || undefined,
    location: filters.location !== "all" ? filters.location : undefined,
    victimCountMin: filters.victimCountMin ? Number(filters.victimCountMin) : undefined,
    victimCountMax: filters.victimCountMax ? Number(filters.victimCountMax) : undefined,
    date: filters.date !== "all" ? filters.date : undefined,
    party: filters.party !== "all" ? filters.party : undefined,
  });

  const locations = useMemo(() => {
    return Array.from(new Set(data?.data?.map(i => i.summary.location))).filter(Boolean);
  }, [data]);

  const incidents = data?.data || [];

  return (
    <div className="w-full h-screen relative">
      <Sheet>
        <SheetTrigger className="absolute top-4 right-4 z-10 bg-black text-white cursor-pointer p-2 rounded shadow">
          🎛️ Filter & Pages
        </SheetTrigger>
        <SheetContent className="p-4 w-[320px]">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>
              This action cannot be undone. This will permanently delete your account
              and remove your data from our servers.
            </SheetDescription>
          </SheetHeader>
          <Input
            value={filters.search}
            onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
            placeholder="Search title or summary..."
          />

          <Select
            value={filters.location}
            onValueChange={val => setFilters(f => ({ ...f, location: val }))}
          >
            <SelectTrigger className="w-full mt-2"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">সব জায়গা</SelectItem>
              {locations.map(loc => (
                <SelectItem key={loc} value={loc}>{loc}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex gap-2 mt-2">
            <Input
              type="number"
              placeholder="Min victims"
              value={filters.victimCountMin}
              onChange={e => setFilters(f => ({ ...f, victimCountMin: e.target.value }))}
            />
            <Input
              type="number"
              placeholder="Max victims"
              value={filters.victimCountMax}
              onChange={e => setFilters(f => ({ ...f, victimCountMax: e.target.value }))}
            />
          </div>

          <Select
            value={filters.date}
            onValueChange={val => setFilters(f => ({ ...f, date: val }))}
          >
            <SelectTrigger className="w-full mt-2"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">সব সময়</SelectItem>
              <SelectItem value="last7days">শেষ ৭ দিন</SelectItem>
              <SelectItem value="last30days">শেষ ৩০ দিন</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filters.party}
            onValueChange={val => setFilters(f => ({ ...f, party: val }))}
          >
            <SelectTrigger className="w-full mt-2"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">সব দল</SelectItem>
              <SelectItem value="আওয়ামী লীগ">আওয়ামী লীগ</SelectItem>
              <SelectItem value="ছাত্রলীগ">ছাত্রলীগ</SelectItem>
              <SelectItem value="স্বেচ্ছাসেবক দল">স্বেচ্ছাসেবক দল</SelectItem>
              <SelectItem value="জাতীয় পার্টি">জাতীয় পার্টি</SelectItem>
            </SelectContent>
          </Select>

          {/* Pagination */}
          <div className="mt-4 flex justify-between">
            <Button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}>Prev</Button>
            <span>
Page
{page}
{" "}
/
{data?.pagination.totalPages || 1}
            </span>
            <Button onClick={() => setPage(p => p + 1)} disabled={page >= (data?.pagination.totalPages || 1)}>Next</Button>
          </div>
        </SheetContent>
      </Sheet>

      <Map
        {...viewport}
        onMove={evt => setViewport(evt.viewState)}
        style={{ width: "100%", height: "100%" }}
        mapStyle="mapbox://styles/mapbox/dark-v11"
        mapboxAccessToken={process.env.NEXT_PUBLIC_MAP_BOX_ACCESS_TOKEN!}
      >
        {isLoading && <MapSkeleton />}

        {incidents.map(incident => (
          <Marker
            key={incident.url}
            longitude={Number(incident.summary.longitude)}
            latitude={Number(incident.summary.latitude)}
            onClick={() => setSelectedIncident(incident)}
          >
            <div className="marker-wrapper">
              <div className="marker-wave"></div>
              <div className="marker-dot text-white flex justify-center items-center">
              {incident.summary.victimCount}
              </div>
            </div>
          </Marker>
        ))}
      </Map>

      <Dialog open={!!selectedIncident} onOpenChange={o => !o && setSelectedIncident(null)}>
        <DialogContent className="sm:max-w-lg">
          {selectedIncident && (
<>
            <DialogHeader>
              <DialogTitle>{selectedIncident.summary.title}</DialogTitle>
              <DialogDescription>{selectedIncident.summary.summary}</DialogDescription>
            </DialogHeader>
            <div className="space-y-2 text-sm">
              <p>
<strong>নিহতের সংখ্যা:</strong>
{" "}
{selectedIncident.summary.victimCount}
              </p>
              <p>
<strong>সন্দেহভাজন:</strong>
{" "}
{selectedIncident.summary.suspectInfo}
              </p>
              {selectedIncident.summary.politicalAffiliation && (
<p>
<strong>দল:</strong>
{" "}
{selectedIncident.summary.politicalAffiliation}
</p>
)}
              <a href={selectedIncident.url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">বিস্তারিত পড়ুন</a>
            </div>
</>
)}
        </DialogContent>
      </Dialog>
    </div>
  );
}
