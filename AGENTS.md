# Project decisions

- Save Commission Report Other amounts through the organization-authorized `save_commission_other_cost` database function, with serialized saves and a partial unique index for rows named Other; this prevents duplicate totals while preserving separately named itemized costs.