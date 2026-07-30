"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Search, CalendarDays, X } from "lucide-react";
import { format } from "date-fns";
import { ms } from "date-fns/locale";
import { useState } from "react";

interface RoomSearchProps {
  onSearch: (query: string) => void;
  onDateChange: (date: string | null) => void;
  searchQuery?: string;
  selectedDate?: string | null;
}

export function RoomSearch({
  onSearch,
  onDateChange,
  searchQuery: initialQuery = "",
  selectedDate: initialDate = null,
}: RoomSearchProps) {
  const [query, setQuery] = useState(initialQuery);
  const [date, setDate] = useState<Date | undefined>(
    initialDate ? new Date(initialDate) : undefined
  );

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    onSearch(value);
  };

  const handleClearDate = () => {
    setDate(undefined);
    onDateChange(null);
  };

  // Format date to display in Malay locale
  const formattedDate = date ? format(date, "dd MMM yyyy", { locale: ms }) : null;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      {/* Search input */}
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Cari bilik..."
          value={query}
          onChange={handleSearchChange}
          className="pl-8"
        />
      </div>

      {/* Date picker */}
      <Popover>
        <PopoverTrigger
          render={
            <Button variant="outline" size="default" className="gap-2">
              <CalendarDays className="size-4" />
              {formattedDate ?? "Ketersediaan"}
            </Button>
          }
        />
        <PopoverContent align="end" className="w-auto p-0">
          <Calendar
            mode="single"
            selected={date}
            onSelect={(newDate) => {
              setDate(newDate);
              onDateChange(
                newDate ? newDate.toISOString().split("T")[0]! : null
              );
            }}
            locale={ms}
            autoFocus
          />
          {date && (
            <div className="border-t px-2.5 py-2">
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={handleClearDate}
              >
                <X className="size-3.5" />
                Kosongkan
              </Button>
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}
