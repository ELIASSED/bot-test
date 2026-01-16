import { hotelConfig } from "../config/hotel.config";

export const googleReviewConfig = {
  hotelName: hotelConfig.name,
  googleMapsReviewUrl: "https://search.google.com/local/writereview?placeid=ChIJ-3oX_v9x5kcR-2f_8W_T-2I", // Example Place ID, user should provide real one
  tripAdvisorUrl: "https://www.tripadvisor.com/Hotel_Review-g187147-d197544-Reviews-Hotel_Choiseul_Opera-Paris_Ile_de_France.html",
};

export function getGoogleReviewMessage() {
  return `We hope you are enjoying your stay at ${googleReviewConfig.hotelName}! If you have a moment, we would greatly appreciate it if you could leave us a review on Google: ${googleReviewConfig.googleMapsReviewUrl}`;
}
