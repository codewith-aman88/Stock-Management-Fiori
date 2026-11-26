sap.ui.define([
    // Core SAPUI5 component and model modules used during application startup.
    "sap/ui/core/UIComponent",
    "sap/ui/model/json/JSONModel",
    "sap/base/Log",
    "com/vendor/stock/model/models"
], function (
    UIComponent,
    JSONModel,
    Log,
    models
) {
    "use strict";

    // Component is the application entry point and initializes models and routing.
    return UIComponent.extend(
        "com.vendor.stock.Component",
        {

            metadata: {
                manifest: "json"
            },

            init: function () {
                // Run the framework component initialization before adding application models.
                UIComponent.prototype.init.apply(
                    this,
                    arguments
                );

                this.setModel(
                    // Expose device capabilities to views through the "device" named model.
                    models.createDeviceModel(),
                    "device"
                );

               var oJSONModel = new JSONModel();

oJSONModel.loadData(
    // Load the sample product catalog relative to the application namespace.
    sap.ui.require.toUrl(
        "com/vendor/stock/model/Products.json"
    )
);


oJSONModel.attachRequestCompleted(function () {
    // Assign a default status to legacy records that do not provide one.
    var aProducts = oJSONModel.getProperty("/Products") || [];
    var aStatuses = ["Open", "In Progress", "Completed"];

    aProducts.forEach(function (oProduct, iIndex) {
        if (!oProduct.Status) {
            oJSONModel.setProperty(
                "/Products/" + iIndex + "/Status",
                aStatuses[Math.floor(Math.random() * aStatuses.length)]
            );
        }
    });
});

oJSONModel.attachRequestFailed(function (oEvent) {
    Log.error("Failed to load product data: " + oEvent.getParameter("message"));
});

this.setModel(oJSONModel);

                this.getRouter().initialize();
            }
        });
});