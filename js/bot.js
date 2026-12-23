// The assistant that answers when you are not on the admin page.
// Edit the rules to match your real services and prices.
// Later you can replace BOT.reply() with a call to an AI service.
(function () {
  var S = window.SITE;

  var rules = [
    { match: /\b(hi|hello|hey|salam|assalamu)\b/i, reply: "Hi! I'm the assistant for " + S.name + ". Ask me about services, pricing, timelines or how a project runs." },
    { match: /(price|pricing|cost|rate|budget|how much|quote)/i, reply: "Pricing depends on the channel and the size of the project. Most clients start with a one-off audit and then a monthly plan. Leave your budget and goals here and I'll pass them on for a proper quote." },
    { match: /(seo|search|rank|google|keyword)/i, reply: "Search work covers an audit, technical fixes, keyword research and content. Results usually start to show in 3 to 6 months. Which site are you working on?" },
    { match: /(\bads?\b|ppc|paid|meta|facebook|campaign)/i, reply: "Paid campaigns run on Google and Meta, built around cost per customer rather than clicks. A test budget and two weeks of data is the usual starting point." },
    { match: /(social|content|post|instagram|linkedin|tiktok)/i, reply: "Social work includes a content calendar, creative, posting and replies. Tell me which platforms matter most and how often you'd like to post." },
    { match: /(email|newsletter|mailchimp|flow|automation)/i, reply: "Email projects cover welcome flows, launches and win-back sequences. Do you already have a list, or are we starting one?" },
    { match: /(how long|timeline|when|deadline|turnaround)/i, reply: "An audit takes about a week. Campaigns usually go live within two weeks of the plan being agreed. Bigger builds are scoped case by case." },
    { match: /(hire|work with|available|availability|book|call|meeting|contact)/i, reply: "Yes, I'm open to new projects. Leave your name and what you need here, or email " + S.email + ". " + S.name + " will reply in this chat when back online." },
    { match: /(portfolio|case|result|example|work)/i, reply: "You can see sample results in the Work section on the home page. Ask here if you'd like one explained in more detail." },
    { match: /(thank|thanks|thx)/i, reply: "You're welcome! Anything else you'd like to ask?" },
  ];

  var offlineNote = S.name + " is away right now, so I'm covering. Your message is saved and will get a personal reply here as soon as they're back.";

  window.BOT = {
    reply: function (text, isFirst) {
      var hit = rules.find(function (r) { return r.match.test(text); });
      var answer = hit ? hit.reply : "Good question. I don't have a ready answer for that one, so I've saved it for a personal reply.";
      return isFirst ? answer + "\n\n" + offlineNote : answer;
    },
  };
})();
