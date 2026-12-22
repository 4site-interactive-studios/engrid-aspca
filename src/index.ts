import { Options, App } from "@4site/engrid-scripts"; // Uses ENGrid via NPM
// import { Options, App } from "../../engrid/packages/scripts"; // Uses ENGrid via Visual Studio Workspace

import "./sass/main.scss";
import { customScript, updateBodyTitleHeight } from "./scripts/main";
import { LegacySocialShare } from "./scripts/legacy_social_share";
import { InformMethod } from "./scripts/inform_method";
import { ImpactStatements } from "./scripts/impact_statements";
import { EcardLabels } from "./scripts/ecard_labels";
import { ETTMessages } from "./scripts/ett_messages";
import { Accordions } from "./scripts/accordions";
import Accessibility from "./scripts/accessibility";
import { RecentSigners } from "./scripts/recent_signers";
import { Gclid } from "./scripts/gclid";

const options: Options = {
  applePay: false,
  CapitalizeFields: true,
  ClickToExpand: true,
  CurrencySymbol: "$",
  DecimalSeparator: ".",
  ThousandsSeparator: ",",
  MediaAttribution: true,
  SkipToMainContentLink: true,
  SrcDefer: true,
  ProgressBar: true,
  MinAmount: 5,
  MaxAmount: 999999,
  MinAmountMessage: "Minimum gift amount is $5",
  MaxAmountMessage: "Maximum gift amount is $999,999",
  Placeholders: {
    "#en__field_transaction_infpostcd": "Recipient ZIP",
  },
  // TidyContact: {
  //   phone_enable: true,
  //   address_enable: true,
  //   cid: "43e5862a-3d73-4ac4-9c0c-b285a0e06e3e",
  //   us_zip_divider: "-",
  //   record_field: "supporter.NOT_TAGGED_4",
  //   date_field: "supporter.NOT_TAGGED_2",
  //   status_field: "supporter.NOT_TAGGED_3",
  //   countries: ["us"],
  //   phone_preferred_countries: ["us"],
  //   phone_record_field: "supporter.NOT_TAGGED_7",
  //   phone_date_field: "supporter.NOT_TAGGED_6",
  //   phone_status_field: "supporter.NOT_TAGGED_5",
  // },
  Debug: App.getUrlParameter("debug") == "true" ? true : false,
  onLoad: () => {
    customScript(App);
    updateBodyTitleHeight();
    new LegacySocialShare();
    new InformMethod(App);
    new ImpactStatements();
    new EcardLabels();
    new ETTMessages();
    new Accordions();
    new Accessibility();
    new RecentSigners();
    new Gclid(App);
  },
  onResize: () => {
    updateBodyTitleHeight();
  },
};
new App(options);
