/*global QUnit*/

sap.ui.define([
	// Load the real controller so unit tests exercise its actual methods.
	"com/vendor/stock/controller/ProductList.controller"
], function (Controller) {
	"use strict";

	QUnit.module("ProductList Controller");

	QUnit.test("I should test the ProductList controller", function (assert) {
		var oAppController = new Controller();
		oAppController.onInit();
		assert.ok(oAppController);
	});

	QUnit.test("Clearing the date range resets both dates", function (assert) {
		var oDateRange = {
			setValue: function (sValue) {
				this.value = sValue;
			},
			setDateValue: function (oDate) {
				this.dateValue = oDate;
			},
			setSecondDateValue: function (oDate) {
				this.secondDateValue = oDate;
			}
		};
		var oController = new Controller();
		oController.byId = function () {
			return oDateRange;
		};

		oController._clearDateRange();

		assert.strictEqual(oDateRange.value, "");
		assert.strictEqual(oDateRange.dateValue, null);
		assert.strictEqual(oDateRange.secondDateValue, null);
	});

});
