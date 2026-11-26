sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/Fragment",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageToast",
    "sap/ui/export/Spreadsheet",
    "sap/m/MessageBox",
    "sap/m/ActionSheet",
    "sap/ui/model/json/JSONModel",
    "sap/m/Button",
  ],
  function (
    Controller,
    Fragment,
    Filter,
    FilterOperator,
    MessageToast,
    Spreadsheet,
    MessageBox,
    ActionSheet,
    JSONModel,
    Button,
  ) {
    "use strict";

    return Controller.extend("com.vendor.stock.controller.ProductList", {
      onInit: function () {
        var oModel = this.getOwnerComponent().getModel();

        oModel.attachRequestCompleted(
          function () {
            this._updateProductCount();
          }.bind(this),
        );

        this.getOwnerComponent()
          .getRouter()
          .getRoute("RouteProductList")
          .attachPatternMatched(this._updateProductCount, this);

        this._oStatusActionSheet = new ActionSheet({
          buttons: ["Open", "In Progress", "Completed"].map(
            function (sStatus) {
              return new Button({
                text: sStatus,
                press: function () {
                  var oContext = this._oStatusContext;
                  oContext
                    .getModel()
                    .setProperty(oContext.getPath() + "/Status", sStatus);
                }.bind(this),
              });
            }.bind(this),
          ),
        });
        this.getView().addDependent(this._oStatusActionSheet);
      },

      _updateProductCount: function () {
        var oBinding = this.byId("idProducts").getBinding("items");
        var iProductCount = oBinding
          ? oBinding.getLength()
          : (this.getView().getModel().getProperty("/Products") || []).length;

        this.byId("idTableTitle").setText(
          "Product Catalog (" + iProductCount + ")",
        );
      },

      onCreateProduct: function () {
        this._openProductDialog();
      },

      onStatusPress: function (oEvent) {
        this._oStatusContext = oEvent.getSource().getBindingContext();
        this._oStatusActionSheet.openBy(oEvent.getSource());
      },

      onEditSelected: function () {
        var aSelectedItems = this.byId("idProducts").getSelectedItems();

        if (aSelectedItems.length !== 1) {
          MessageToast.show("Select one product to edit.");
          return;
        }

        this._openProductDialog(
          aSelectedItems[0].getBindingContext().getObject(),
        );
      },

      onViewSelected: function () {
        var aSelectedItems = this.byId("idProducts").getSelectedItems();

        if (!aSelectedItems.length) {
          MessageToast.show("Select at least one product to view.");
          return;
        }

        var aProductIDs = aSelectedItems.map(function (oItem) {
          return Number(oItem.getBindingContext().getProperty("ProductID"));
        });

        this._storeCarouselProductIDs(aProductIDs);

        this.getOwnerComponent().getRouter().navTo("RouteProductDetail", {
          ProductID: aProductIDs[0],
        });
      },

      onDeleteSelected: function () {
        var oTable = this.byId("idProducts");
        var aSelectedItems = oTable.getSelectedItems();

        if (!aSelectedItems.length) {
          MessageToast.show("Select at least one product to delete.");
          return;
        }

        MessageBox.confirm(
          "Delete " + aSelectedItems.length + " selected product(s)?",
          {
            actions: [MessageBox.Action.DELETE, MessageBox.Action.CANCEL],
            emphasizedAction: MessageBox.Action.DELETE,
            onClose: function (sAction) {
              if (sAction !== MessageBox.Action.DELETE) {
                return;
              }

              var oModel = this.getView().getModel();
              var aProducts = oModel.getProperty("/Products");
              var aPaths = aSelectedItems.map(function (oItem) {
                return oItem.getBindingContext().getPath();
              });

              aPaths
                .map(function (sPath) {
                  return Number(sPath.substring(sPath.lastIndexOf("/") + 1));
                })
                .sort(function (iFirst, iSecond) {
                  return iSecond - iFirst;
                })
                .forEach(function (iIndex) {
                  aProducts.splice(iIndex, 1);
                });

              oModel.setProperty("/Products", aProducts);
              oTable.removeSelections(true);
              this._updateProductCount();
              MessageToast.show("Selected products deleted.");
            }.bind(this),
          },
        );
      },

      _openProductDialog: function (oProduct) {
        this._oEditingProduct = oProduct || null;

        if (!this._pProductDialog) {
          this._pProductDialog = Fragment.load({
            id: this.getView().getId(),
            name: "com.vendor.stock.view.ProductDialog",
            controller: this,
          }).then(
            function (oDialog) {
              this.getView().addDependent(oDialog);
              return oDialog;
            }.bind(this),
          );
        }

        this._pProductDialog.then(
          function (oDialog) {
            var oEditingProduct = this._oEditingProduct;
            var bIsEdit = Boolean(oEditingProduct);

            oDialog.setTitle(bIsEdit ? "Edit Product" : "Add Product");
            this.byId("productName").setValue(
              bIsEdit ? oEditingProduct.ProductName : "",
            );
            this.byId("productCategory").setSelectedKey(
              bIsEdit ? String(oEditingProduct.CategoryID) : "",
            );
            this.byId("productCreatedDate").setValue(
              bIsEdit
                ? oEditingProduct.CreatedDate
                : new Date().toISOString().slice(0, 10),
            );
            this.byId("productUnitPrice").setValue(
              bIsEdit ? String(oEditingProduct.UnitPrice) : "",
            );
            this.byId("productUnitsInStock").setValue(
              bIsEdit ? String(oEditingProduct.UnitsInStock) : "0",
            );
            this.byId("productQuantityPerUnit").setValue(
              bIsEdit ? oEditingProduct.QuantityPerUnit || "" : "",
            );
            oDialog.open();
          }.bind(this),
        );
      },

      onSaveProductDialog: function () {
        this._saveProductDialog(this._updateProductCount.bind(this));
      },

      _saveProductDialog: function (fnAfterSave) {
        var oModel = this.getOwnerComponent().getModel();
        var aCategories = oModel.getProperty("/Categories") || [];
        var oEditingProduct = this._oEditingProduct;
        var bIsEdit = Boolean(oEditingProduct);
        var sName = this.byId("productName").getValue().trim();
        var sCategoryID = this.byId("productCategory").getSelectedKey();
        var sCreatedDate = this.byId("productCreatedDate").getValue();
        var dCreatedDate = this.byId("productCreatedDate").getDateValue();
        var sPrice = this.byId("productUnitPrice").getValue();
        var sStock = this.byId("productUnitsInStock").getValue();
        var fUnitPrice = Number(sPrice);
        var iUnitsInStock = Number(sStock);
        var oCategory = aCategories.find(function (oItem) {
          return String(oItem.CategoryID) === sCategoryID;
        });
        var aValidationResults = [
          Boolean(sName),
          Boolean(oCategory),
          Boolean(sCreatedDate),
          Boolean(dCreatedDate),
          sPrice !== "",
          sStock !== "",
          Number.isFinite(fUnitPrice),
          fUnitPrice >= 0,
          Number.isInteger(iUnitsInStock),
          iUnitsInStock >= 0,
        ];

        if (aValidationResults.indexOf(false) !== -1) {
          MessageToast.show("Enter valid product details before saving.");
          return;
        }

        var aProducts = oModel.getProperty("/Products") || [];
        var iProductIndex = bIsEdit
          ? aProducts.findIndex(function (oItem) {
              return oItem.ProductID === oEditingProduct.ProductID;
            })
          : -1;

        if (bIsEdit && iProductIndex < 0) {
          MessageToast.show("This product is no longer available.");
          return;
        }

        var iNextProductID =
          aProducts.reduce(function (iMaxID, oItem) {
            return Math.max(iMaxID, Number(oItem.ProductID) || 0);
          }, 0) + 1;
        var oUpdatedProduct = {
          ProductID: bIsEdit ? oEditingProduct.ProductID : iNextProductID,
          ProductName: sName,
          CategoryID: Number(oCategory.CategoryID),
          CategoryName: oCategory.CategoryName,
          UnitPrice: fUnitPrice,
          CreatedDate: sCreatedDate,
          UnitsInStock: iUnitsInStock,
          QuantityPerUnit: this.byId("productQuantityPerUnit")
            .getValue()
            .trim(),
          Status: bIsEdit ? oEditingProduct.Status || "Open" : "Open",
        };

        if (bIsEdit) {
          oModel.setProperty("/Products/" + iProductIndex, oUpdatedProduct);
          var oDetailModel = this.getView().getModel("detail");
          if (oDetailModel) {
            oDetailModel.setData(oUpdatedProduct);
          }
        } else {
          aProducts.push(oUpdatedProduct);
          oModel.setProperty("/Products", aProducts);
        }

        this.byId("productDialog").close();
        this._oEditingProduct = null;
        fnAfterSave();
        MessageToast.show(bIsEdit ? "Product updated." : "Product added.");
      },

      onCancelProductDialog: function () {
        this.byId("productDialog").close();
        this._oEditingProduct = null;
      },

      onGetSelected: function () {
        var aSelectedItems = this.byId("idProducts").getSelectedItems();

        var aProducts = [];

        aSelectedItems.forEach(function (oItem) {
          aProducts.push(oItem.getBindingContext().getObject());
        });
      },

      onApplyFilters: function () {
        var sCategoryID = this.byId("idCategory").getSelectedKey();
        var sProductID = this.byId("idProductID").getValue().trim();
        var sProductName = this.byId("_IDGenSearchField").getValue().trim();
        var oDateRange = this.byId("idDateRange");
        var dFrom = oDateRange.getDateValue();
        var dTo = oDateRange.getSecondDateValue();
        var aFilters = [];

        if (Boolean(dFrom) !== Boolean(dTo)) {
          MessageToast.show("Select both dates for the date range filter.");
          return;
        }

        if (sProductID && !/^\d+$/.test(sProductID)) {
          MessageToast.show("Enter a valid product ID.");
          return;
        }

        if (sProductID) {
          aFilters.push(
            new Filter(
              "ProductID",
              FilterOperator.EQ,
              parseInt(sProductID, 10),
            ),
          );
        }

        if (sCategoryID) {
          aFilters.push(
            new Filter(
              "CategoryID",
              FilterOperator.EQ,
              parseInt(sCategoryID, 10),
            ),
          );
        }

        if (sProductName) {
          aFilters.push(
            new Filter("ProductName", FilterOperator.Contains, sProductName),
          );
        }

        if (dFrom && dTo) {
          var sFrom = this._formatDateForFilter(dFrom);
          var sTo = this._formatDateForFilter(dTo);
          aFilters.push(
            new Filter({
              path: "CreatedDate",
              test: function (sValue) {
                return sValue >= sFrom && sValue <= sTo;
              },
            }),
          );
        }

        if (!aFilters.length) {
          MessageToast.show("Select at least one filter before pressing Go.");
          return;
        }

        var oCombinedFilter =
          aFilters.length === 1
            ? aFilters[0]
            : new Filter({
                filters: aFilters,
                and: true,
              });
        this.byId("idProducts").getBinding("items").filter([oCombinedFilter]);
        this._updateProductCount();
      },

      _formatDateForFilter: function (oDate) {
        var sMonth = ("0" + (oDate.getMonth() + 1)).slice(-2);
        var sDay = ("0" + oDate.getDate()).slice(-2);

        return oDate.getFullYear() + "-" + sMonth + "-" + sDay;
      },

      onCancelFilters: function () {
        this.byId("idCategory").setSelectedKey("");
        this.byId("idCategory").setValue("");
        this.byId("idProductID").setValue("");
        this.byId("_IDGenSearchField").setValue("");
        this._clearDateRange();
        this.byId("idProducts").getBinding("items").filter([]);
        this._updateProductCount();
      },

      _clearDateRange: function () {
        var oDateRange = this.byId("idDateRange");
        oDateRange.setValue("");
        oDateRange.setDateValue(null);
        oDateRange.setSecondDateValue(null);
      },

      _storeCarouselProductIDs: function (aProductIDs) {
        this.getOwnerComponent().setModel(
          new JSONModel({ ProductIDs: aProductIDs }),
          "carouselState",
        );
      },

      onProductPress: function (oEvent) {
        var oContext = oEvent.getSource().getBindingContext();
        var iProductID = Number(oContext.getProperty("ProductID"));
        var aSelectedItems = this.byId("idProducts").getSelectedItems();
        var aProductIDs = aSelectedItems.map(function (oItem) {
          return Number(oItem.getBindingContext().getProperty("ProductID"));
        });

        if (aProductIDs.indexOf(iProductID) < 0) {
          aProductIDs = [iProductID];
        }

        this._storeCarouselProductIDs(aProductIDs);

        this.getOwnerComponent().getRouter().navTo("RouteProductDetail", {
          ProductID: iProductID,
        });
      },

      onDownload: function () {
        var oBinding = this.byId("idProducts").getBinding("items");
        var aProducts = oBinding
          .getContexts(0, oBinding.getLength())
          .map(function (oContext) {
            return oContext.getObject();
          });

        var aCols = [
          {
            label: "Product ID",
            property: "ProductID",
          },

          {
            label: "Product Name",
            property: "ProductName",
          },

          {
            label: "Category",
            property: "CategoryName",
          },

          {
            label: "Created Date",
            property: "CreatedDate",
          },

          {
            label: "Unit Price",
            property: "UnitPrice",
          },

          {
            label: "Units In Stock",
            property: "UnitsInStock",
          },

          {
            label: "Status",
            property: "Status",
          },
        ];

        // Create a new Spreadsheet instance and build the spreadsheet

        var oSettings = {
          workbook: {
            columns: aCols,
          },

          dataSource: aProducts,

          fileName: "ProductCatalog.xlsx",
        };

        var oSheet = new Spreadsheet(oSettings);

        oSheet.build();

        MessageToast.show(
          "Download Started (" + aProducts.length + " products)",
        );
      },
    });
  },
);
