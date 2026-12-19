import {getHelpPageMetadata} from "@/lib/help";
import HotelHandbook from "@/components/marketing/HotelHandbook";
import {handbook} from "@/lib/marketing/hotel-handbook";
export async function generateMetadata({searchParams={}}={}){
 const copy=handbook[(await searchParams).lang==="es"?"es":"en"];
 return {...getHelpPageMetadata("changelog"),title:copy.changes,description:copy.releases[0][1]};
}
export default async function Page({searchParams={}}={}){
 return <HotelHandbook lang={(await searchParams).lang==="es"?"es":"en"} changes/>;
}
