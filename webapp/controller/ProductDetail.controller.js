sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/Fragment",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (
    Controller,
    Fragment,
    JSONModel,
    MessageToast,
    MessageBox
) {

    "use strict";

    return Controller.extend(
        "com.vendor.stock.controller.ProductDetail",
        {

            onInit: function () {

                this.getOwnerComponent()
                    .getRouter()
                    .getRoute("RouteProductDetail")
                    .attachPatternMatched(
                        this._onObjectMatched,
                        this
                    );
            },

            _onObjectMatched: function (oEvent) {
                var iActiveProductID = Number(
                    oEvent.getParameter("arguments").ProductID
                );
                var oStateModel = this.getOwnerComponent().getModel("carouselState");
                var aProductIDs = oStateModel
                    ? oStateModel.getProperty("/ProductIDs") || []
                    : [];

                aProductIDs = aProductIDs.map(Number).filter(Number.isFinite);

                if (aProductIDs.indexOf(iActiveProductID) < 0) {
                    aProductIDs = [iActiveProductID];
                }

                var aAllProducts = this.getOwnerComponent()
                    .getModel()
                    .getProperty("/Products") || [];
                var oActiveProduct = aAllProducts.find(function (oProduct) {
                    return Number(oProduct.ProductID) === iActiveProductID;
                });

                if (!oActiveProduct) {
                    MessageToast.show("The selected product is no longer available.");
                    this.onNavBack();
                    return;
                }

                var aProducts = aProductIDs.map(function (iProductID) {
                    return aAllProducts.find(function (oProduct) {
                        return Number(oProduct.ProductID) === iProductID;
                    });
                }).filter(Boolean);

                if (oStateModel) {
                    oStateModel.setProperty(
                        "/ProductIDs",
                        aProducts.map(function (oProduct) {
                            return Number(oProduct.ProductID);
                        })
                    );
                }
                var oCarouselModel = this.getView().getModel("carousel");
                var aCurrentProducts = oCarouselModel
                    ? oCarouselModel.getProperty("/Products") || []
                    : [];
                var bSameProducts = aCurrentProducts.length === aProducts.length &&
                    aProducts.every(function (oProduct, iIndex) {
                        return Number(aCurrentProducts[iIndex].ProductID) ===
                            Number(oProduct.ProductID);
                    });

                if (!bSameProducts) {
                    this.getView().setModel(new JSONModel({
                        Products: aProducts
                    }), "carousel");
                }

                this.getView().setModel(new JSONModel(oActiveProduct), "detail");
                this._iCurrentProductID = iActiveProductID;

                var iActiveIndex = aProducts.findIndex(function (oProduct) {
                    return Number(oProduct.ProductID) === iActiveProductID;
                });
                var oCarousel = this.byId("productCarousel");
                var oActivePage = oCarousel.getPages()[iActiveIndex];

                if (oActivePage && oCarousel.getActivePage() !== oActivePage.getId()) {
                    oCarousel.setActivePage(oActivePage.getId());
                }
            },

            onCarouselPageChanged: function (oEvent) {
                var sActivePageID = oEvent.getParameter("newActivePageId");
                var oCarousel = this.byId("productCarousel");
                var oActivePage = oCarousel.getPages().find(function (oPage) {
                    return oPage.getId() === sActivePageID;
                });
                var oContext = oActivePage &&
                    oActivePage.getBindingContext("carousel");

                if (!oContext) {
                    return;
                }

                var oProduct = oContext.getObject();
                var iProductID = Number(oProduct.ProductID);

                this.getView().getModel("detail").setData(oProduct);

                if (this._iCurrentProductID !== iProductID) {
                    this._iCurrentProductID = iProductID;
                    this.getOwnerComponent().getRouter().navTo("RouteProductDetail", {
                        ProductID: iProductID
                    }, true);
                }
            },

            onEditProduct: function (oEvent) {
                var oContext = oEvent.getSource().getBindingContext("carousel");
                var oProduct = oContext ? oContext.getObject() :
                    this.getView().getModel("detail").getData();
                this._openProductDialog(oProduct);
            },

            onSaveProductDialog: function () {
                this._saveProductDialog(this._syncCarouselProduct.bind(this));
            },

            _openProductDialog: function (oProduct) {
                this._oEditingProduct = oProduct || null;

                if (!this._pProductDialog) {
                    this._pProductDialog = Fragment.load({
                        id: this.getView().getId(),
                        name: "com.vendor.stock.view.ProductDialog",
                        controller: this
                    }).then(function (oDialog) {
                        this.getView().addDependent(oDialog);
                        return oDialog;
                    }.bind(this));
                }

                this._pProductDialog.then(function (oDialog) {
                    var oEditingProduct = this._oEditingProduct;
                    var bIsEdit = Boolean(oEditingProduct);

                    oDialog.setTitle(bIsEdit ? "Edit Product" : "Add Product");
                    this.byId("productName").setValue(
                        bIsEdit ? oEditingProduct.ProductName : ""
                    );
                    this.byId("productCategory").setSelectedKey(
                        bIsEdit ? String(oEditingProduct.CategoryID) : ""
                    );
                    this.byId("productCreatedDate").setValue(
                        bIsEdit ? oEditingProduct.CreatedDate :
                            new Date().toISOString().slice(0, 10)
                    );
                    this.byId("productUnitPrice").setValue(
                        bIsEdit ? String(oEditingProduct.UnitPrice) : ""
                    );
                    this.byId("productUnitsInStock").setValue(
                        bIsEdit ? String(oEditingProduct.UnitsInStock) : "0"
                    );
                    this.byId("productQuantityPerUnit").setValue(
                        bIsEdit ? oEditingProduct.QuantityPerUnit || "" : ""
                    );
                    oDialog.open();
                }.bind(this));
            },

            _saveProductDialog: function (fnAfterSave) {
                var oModel = this.getOwnerComponent().getModel();
                var aCategories = oModel.getProperty("/Categories") || [];
                var oEditingProduct = this._oEditingProduct;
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
                    iUnitsInStock >= 0
                ];

                if (aValidationResults.indexOf(false) !== -1) {
                    MessageToast.show("Enter valid product details before saving.");
                    return;
                }

                var aProducts = oModel.getProperty("/Products") || [];
                var iProductIndex = aProducts.findIndex(function (oItem) {
                    return oItem.ProductID === oEditingProduct.ProductID;
                });

                if (iProductIndex < 0) {
                    MessageToast.show("This product is no longer available.");
                    return;
                }

                var oUpdatedProduct = {
                    ProductID: oEditingProduct.ProductID,
                    ProductName: sName,
                    CategoryID: Number(oCategory.CategoryID),
                    CategoryName: oCategory.CategoryName,
                    UnitPrice: fUnitPrice,
                    CreatedDate: sCreatedDate,
                    UnitsInStock: iUnitsInStock,
                    QuantityPerUnit: this.byId("productQuantityPerUnit").getValue().trim(),
                    Status: oEditingProduct.Status || "Open"
                };

                oModel.setProperty("/Products/" + iProductIndex, oUpdatedProduct);
                var oDetailModel = this.getView().getModel("detail");
                if (oDetailModel) {
                    oDetailModel.setData(oUpdatedProduct);
                }

                this.byId("productDialog").close();
                this._oEditingProduct = null;
                fnAfterSave();
                MessageToast.show("Product updated.");
            },

            _syncCarouselProduct: function () {
                var oProduct = this.getView().getModel("detail").getData();
                var oCarouselModel = this.getView().getModel("carousel");
                var aProducts = oCarouselModel.getProperty("/Products") || [];
                var iProductIndex = aProducts.findIndex(function (oItem) {
                    return oItem.ProductID === oProduct.ProductID;
                });

                if (iProductIndex >= 0) {
                    oCarouselModel.setProperty("/Products/" + iProductIndex, oProduct);
                }
            },

            onCancelProductDialog: function () {
                this.byId("productDialog").close();
                this._oEditingProduct = null;
            },

            onDeleteProduct: function (oEvent) {
                var oContext = oEvent.getSource().getBindingContext("carousel");
                var oProduct = oContext ? oContext.getObject() :
                    this.getView().getModel("detail").getData();

                MessageBox.confirm("Delete this product?", {
                    actions: [MessageBox.Action.DELETE, MessageBox.Action.CANCEL],
                    emphasizedAction: MessageBox.Action.DELETE,
                    onClose: function (sAction) {
                        if (sAction !== MessageBox.Action.DELETE) {
                            return;
                        }

                        var oModel = this.getOwnerComponent().getModel();
                        var aProducts = oModel.getProperty("/Products") || [];
                        var iProductIndex = aProducts.findIndex(function (oItem) {
                            return oItem.ProductID === oProduct.ProductID;
                        });

                        if (iProductIndex < 0) {
                            MessageToast.show("This product is no longer available.");
                            this.onNavBack();
                            return;
                        }

                        aProducts.splice(iProductIndex, 1);
                        oModel.setProperty("/Products", aProducts);
                        MessageToast.show("Product deleted.");
                        this.onNavBack();
                    }.bind(this)
                });
            },

            onNavBack: function () {
                var oStateModel = this.getOwnerComponent().getModel("carouselState");

                if (oStateModel) {
                    oStateModel.setProperty("/ProductIDs", []);
                }
                this.getOwnerComponent()
                    .getRouter()
                    .navTo("RouteProductList");
            }
        });
});