import { useContext } from "react";
import { DateFilterContext } from "../components/providers/date-filter-provider";

export default function useDateFilter() {
  const context = useContext(DateFilterContext);
  if (!context) throw new Error("useDateFilter must be used inside DateFilterProvider");
  return context;
}
