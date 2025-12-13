import { connect } from "datocms-plugin-sdk";
import { render } from "./utils/render.tsx";
import "datocms-react-ui/styles.css";
import { LocaleDetector } from "./LocaleDetector.tsx";
import { buildClient } from "@datocms/cma-client-browser";
// Plugins can have their own parameters for saving arbitrary data
export type PluginParameters = {
  currentLocale?: string;
}

connect({

  // We use an item form outlet to capture form-level data from the UI
  // https://www.datocms.com/docs/plugin-sdk/form-outlets#record-form-outlets
  itemFormOutlets() {
    return [
      {
        id: "localeDetector", // Can be anything; doesn't matter in this use case
        initialHeight: 0, // But we don't actually need to display anything
      },
    ];
  },

  // Here we "render" the outlet just so we can perform the locale-checking logic
  // See LocaleDetector.tsx for the actual logic
  renderItemFormOutlet(_id, ctx) {
    render(<LocaleDetector ctx={ctx} />);
  },
  // Intercept record save: https://www.datocms.com/docs/plugin-sdk/event-hooks#onBeforeItemUpsert
 /* async onBeforeItemUpsert(record, ctx) {
    const itemId = record?.data?.id;

    const {currentLocale} = ctx.plugin.attributes.parameters as PluginParameters; // We have to tell TypeScript what the parmas are

    const client = buildClient({ apiToken: 'ccf8357456b4fe16df79ee7b15df79', environment: "main-copy-2024-02-13" });
    const fullItem = await client.items.find(itemId);
    const storedStatuses = fullItem.environment_publish_status ||  fullItem.attributes?.environment_publish_status
     ||  {};

    const editedStatuses = record?.data?.attributes?.environment_publish_status || record?.attributes?.environment_publish_status ||  {};
   const localizedStatuses = { ...storedStatuses, ...editedStatuses };

     console.log('localize:',localizedStatuses);
     const currentValue = localizedStatuses[currentLocale]?.toLowerCase() || "";
     console.log('currvalue:',currentValue);

     if (currentValue === "production") {
        const recordSaveConfirmation = await ctx.openConfirm({
        title: `Save record?`,
        content: `You are editing locale "${currentLocale}" and its environment_publish_status = PRODUCTION. Are you sure you want to continue?`,        cancel: { label: "Cancel", value: false },
        choices: [{ label: "Save", value: true, intent: "positive" }],
        });

        // If canceled, block the save
        if (!recordSaveConfirmation) {
          ctx
            .alert("Record save canceled.") // Let the user know why the save didn't occur
            .then(); // Bypass async/await so we don't block the main thread
          return false;
        }
    }
    return true;
  } */
    async onBeforeItemUpsert(record, ctx) {

  const itemId = record?.data?.id;
  if (!itemId) return true;
  const client = buildClient({ apiToken: 'ccf8357456b4fe16df79ee7b15df79'});

  // Fetch full item explicitly
const fullItem = await client.items.find(itemId);
const storedStatuses = fullItem.environment_publish_status  ||  {};

const editedStatuses = record?.data?.attributes?.environment_publish_status  ||  {};

const finalStatuses: Record<string, string> = {
  ...(storedStatuses || {}),
  ...(editedStatuses || {}),
};

const productionLocales = Object.keys(finalStatuses)
  .filter((locale) => finalStatuses[locale]?.toLowerCase() === "production")
  .join(", ");

  if (productionLocales.length > 0) {
    const confirmed = await ctx.openConfirm({
      title: `Confirm Save`,
      content: `[\n\n${productionLocales}\n\n] pages Environment Publish Status is set to "Production" if any changes are made to these pages kindly update the status to UAT and then save.\n\n\n\n`,
      cancel: { label: "Cancel", value: false },
      choices: [{ label: "Save", value: true, intent: "positive" }],
    });

    if (!confirmed) {
      await ctx.alert("Save cancelled.");
      return false;
    }
  }

  return true;
}
  });

