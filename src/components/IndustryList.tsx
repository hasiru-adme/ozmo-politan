const industries: [string, string[]][] = [
  ["Construction & Trades", ["Electricians", "Plumbers & gas fitters", "Carpenters & joiners", "Painters & decorators", "Tiling, flooring & concreting", "Air conditioning / HVAC", "Roofing & guttering", "Handyman services"]],
  ["Cleaning & Property Maintenance", ["House cleaning", "Commercial & office cleaning", "End of lease cleaning", "Carpet & window cleaning", "Lawn, gardening & landscaping", "Pest control", "Pool maintenance"]],
  ["Food & Hospitality", ["Cafés", "Restaurants & bistros", "Takeaway shops", "Food trucks & coffee vans", "Bakeries", "Catering", "Home-based food businesses", "B&Bs / Airbnb management"]],
  ["Retail & E-commerce", ["Convenience stores", "Specialty grocers", "Greengrocers & butchers", "Fashion boutiques", "Gift & homeware shops", "Online stores", "Newsagencies"]],
  ["Transport & Logistics", ["Rideshare drivers", "Taxis & chauffeurs", "Couriers", "Food delivery", "Removalists"]],
  ["Health & Care", ["NDIS support providers", "Home aged care", "Family day care", "Physio, chiro & massage", "Medical & dental clinics", "Counselling & psychology"]],
  ["Beauty, Wellness & Fitness", ["Hair, barber & beauty salons", "Nail, lash & brow studios", "Personal trainers", "Gyms, yoga & Pilates"]],
  ["Automotive", ["Mechanics", "Tyre & battery services", "Car wash & detailing", "Window tinting & windscreens"]],
  ["IT, Digital & Creative", ["Web & app development", "IT support & repairs", "Marketing & SEO agencies", "Graphic design & printing", "Photography & video"]],
  ["Professional Services", ["Bookkeepers & tax agents", "Mortgage brokers", "Real estate & property managers", "Law firms & migration agents", "Virtual assistants"]],
  ["Education & Training", ["Private tutors", "Driving schools", "Music, dance & art classes", "Swim schools"]],
  ["Pet Services", ["Mobile dog grooming", "Dog walking & pet sitting", "Pet training"]],
];

export default function IndustryList() {
  return (
    <div className="mt-14">
      <h3 className="text-2xl font-medium text-ink">Industries we can help</h3>
      <div className="mt-6 grid items-start gap-3 md:grid-cols-2 lg:grid-cols-3">
        {industries.map(([title, items]) => (
          <details key={title} className="rounded-2xl border border-line p-5">
            <summary className="cursor-pointer font-medium text-ink">{title}</summary>
            <ul className="mt-3 space-y-1.5 text-sm text-muted">
              {items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </div>
  );
}
