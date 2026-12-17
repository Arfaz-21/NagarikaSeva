// English translations for the Schemes module

export const translations = {
  // Navigation & General
  app_title: 'NagarikaSeva',
  government_schemes: 'Government Schemes',
  explore_schemes: 'Explore Schemes',
  find_schemes: 'Find Schemes For You',
  application_tracker: 'Application Tracker',
  search_placeholder: 'Search schemes...',
  search_no_results: 'No schemes found',
  clear_all: 'Clear all filters',
  load_more: 'Load more',
  view_details: 'View Details',
  check_eligibility: 'Check my eligibility',
  track_application: 'Track Application',
  apply_now: 'Apply Now',
  official_portal: 'Official Portal',
  last_updated: 'Last updated',

  // Explore Page
  explore_title: 'Explore Government Schemes',
  explore_subtitle: 'Find the right scheme for your needs',
  stats_total_schemes: 'Total Schemes',
  stats_central_schemes: 'Central Schemes',
  stats_state_schemes: 'State/UT Schemes',
  category_tab: 'Categories',
  state_tab: 'States/UTs',
  ministry_tab: 'Central Ministries',
  find_schemes_based_on: {
    category: 'Find schemes based on categories',
    state: 'Find schemes by State/UT',
    ministry: 'Find schemes by Central Ministry',
  },
  featured_scheme: 'Featured Scheme',
  scheme: 'scheme',
  schemes: 'schemes',
  view_all: 'View All',
  hero_title: 'Find Schemes That Match Your Profile',
  hero_subtitle: 'Get personalized recommendations based on your situation',
  hero_cta: 'Find Schemes For You',
  search_by_keyword: 'Search by keyword, ministry, or tags',
  karnataka_label: 'Karnataka',
  state_schemes_count: 'State: {count}',
  central_in_state: 'Central: {count}',
  ministry_schemes_count: '{count} Schemes',
  no_schemes_in_category: 'No schemes in this category',
  no_schemes_in_state: 'No schemes in this state',
  information_disclaimer: 'Information is for guidance. Please confirm details on the official portal before applying.',

  // Category Grid
  category_agriculture: 'Agriculture',
  category_rural_environment: 'Rural & Environment',
  category_banking_insurance: 'Banking, Financial Services & Insurance',
  category_business: 'Business & Entrepreneurship',
  category_education: 'Education & Learning',
  category_health: 'Health & Wellness',
  category_housing: 'Housing & Shelter',
  category_law_justice: 'Public Safety, Law & Justice',
  category_science_it: 'Science, IT & Communications',
  category_skills_employment: 'Skills & Employment',
  category_social_welfare: 'Social Welfare & Empowerment',
  category_sports_culture: 'Sports & Culture',
  category_transport: 'Transport & Infrastructure',
  category_travel_tourism: 'Travel & Tourism',
  category_utility_sanitation: 'Utility & Sanitation',
  category_women_child: 'Women and Child',

  // ... rest of the translations
}

export const getTranslation = (key) => {
  return translations[key] || key
}
