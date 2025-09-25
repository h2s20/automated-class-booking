import ClassBookingAutomation from "./classBooking.js";

// Example usage of the class booking automation
async function exampleUsage() {
  const automation = new ClassBookingAutomation();

  try {
    await automation.init();

    const bookingDetails = {
      url: "https://example-booking-site.com",
      username: "your-username",
      password: "your-password",
      className: "Yoga Class",
      bookingTime: "10:00 AM",
    };

    const success = await automation.bookClass(bookingDetails);

    if (success) {
      console.log("✅ Class booking completed successfully!");
    } else {
      console.log("❌ Class booking failed");
    }
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await automation.close();
  }
}

// Uncomment to run the example
// exampleUsage();

export { exampleUsage };
